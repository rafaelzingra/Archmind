package com.archmind.projetos;

import com.archmind.acesso.ApiException;
import com.archmind.acesso.Validacao;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Regras de criação de projeto (e cliente novo), compartilhadas com o aceite de cotações. */
@Service
public class ProjetoServico {

    public record NovoCliente(String nome, String email, String telefone) {}

    public record NovoProjeto(String nome, String prazo, BigDecimal areaM2,
            String clienteId,
            NovoCliente cliente,
            String tipo,
            String local,
            String marcoRotulo) {}

    private final JdbcTemplate jdbc;
    private final Clock clock;

    public ProjetoServico(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    private static UUID uuidOuNulo(String s) {
        try {
            return UUID.fromString(s);
        } catch (IllegalArgumentException | NullPointerException e) {
            return null;
        }
    }

    /**
     * Confere que o projeto é deste escritório e não está arquivado, travando a linha para leitura
     * (vale na transação de quem chama). Com {@code projetoAtual} igual ao projeto, o item que já
     * está nele segue editável.
     */
    public void exigirAtivo(UUID projetoId, UUID escritorioId, UUID projetoAtual) {
        java.util.List<Boolean> r = jdbc.query(
                "select arquivado_em is not null as arq from projeto where id = ? and escritorio_id = ? for share",
                (rs, n) -> rs.getBoolean("arq"),
                projetoId,
                escritorioId);
        if (r.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "projeto_nao_encontrado");
        }
        if (r.get(0) && !projetoId.equals(projetoAtual)) {
            throw new ApiException(HttpStatus.CONFLICT, "projeto_arquivado");
        }
    }

    @Transactional
    public void arquivar(UUID id, UUID escritorioId) {
        java.util.List<UUID> r = jdbc.query(
                "select id from projeto where id = ? and escritorio_id = ? for update",
                (rs, n) -> rs.getObject("id", UUID.class),
                id,
                escritorioId);
        if (r.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "projeto_nao_encontrado");
        }
        Integer ocupado = jdbc.queryForObject(
                "select count(*) from trabalho_agente where projeto_id = ? and estado in ('ANDANDO', 'DEVOLVIDO')",
                Integer.class,
                id);
        if (ocupado != null && ocupado > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "agente_trabalhando");
        }
        jdbc.update(
                "update projeto set arquivado_em = coalesce(arquivado_em, ?) where id = ? and escritorio_id = ?",
                OffsetDateTime.now(clock),
                id,
                escritorioId);
    }

    @Transactional
    public void restaurar(UUID id, UUID escritorioId) {
        int n = jdbc.update(
                "update projeto set arquivado_em = null where id = ? and escritorio_id = ?", id, escritorioId);
        if (n == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, "projeto_nao_encontrado");
        }
        jdbc.update(
                "update cliente set arquivado_em = null where escritorio_id = ? and id = (select cliente_id from projeto where id = ?)",
                escritorioId,
                id);
    }

    @Transactional
    public UUID criar(UUID escritorioId, NovoProjeto corpo) {
        return criar(escritorioId, corpo, false);
    }

    /** Com {@code opcionais}, prazo e área podem faltar (só o aceite de cotação usa). */
    @Transactional
    public UUID criar(UUID escritorioId, NovoProjeto corpo, boolean opcionais) {
        Map<String, String> erros = Validacao.novo();
        String nome = corpo.nome() == null ? "" : corpo.nome().trim();
        if (nome.isEmpty() || nome.length() > 120) {
            erros.put("nome", "Informe o nome do projeto (até 120 caracteres)");
        }
        LocalDate prazo = null;
        try {
            prazo = corpo.prazo() == null || (opcionais && corpo.prazo().isBlank())
                    ? null
                    : LocalDate.parse(corpo.prazo().trim());
        } catch (DateTimeParseException e) {
            // erro abaixo
        }
        if (prazo == null && !(opcionais && (corpo.prazo() == null || corpo.prazo().isBlank()))) {
            erros.put("prazo", "Informe o prazo");
        }
        BigDecimal area = corpo.areaM2();
        if ((area == null && !opcionais)
                || (area != null
                && (area.signum() <= 0
                || area.stripTrailingZeros().scale() > 2
                        || area.compareTo(new BigDecimal("99999999.99")) > 0))) {
            erros.put("areaM2", "Informe uma área maior que zero, com até 2 casas decimais");
        }

        String tipo = corpo.tipo() == null ? "" : corpo.tipo().trim();
        if (tipo.length() > 60) {
            erros.put("tipo", "O tipo pode ter até 60 caracteres");
        }
        String local = corpo.local() == null ? "" : corpo.local().trim();
        if (local.length() > 120) {
            erros.put("local", "O local pode ter até 120 caracteres");
        }
        String marco = corpo.marcoRotulo() == null ? "" : corpo.marcoRotulo().trim();
        if (marco.length() > 40) {
            erros.put("marcoRotulo", "O rótulo do marco pode ter até 40 caracteres");
        }

        UUID clienteId = null;
        NovoCliente novo = corpo.cliente();
        boolean temId = corpo.clienteId() != null;
        if (temId == (novo != null)) {
            erros.put("cliente", "Escolha um cliente ou informe um novo");
        } else if (temId) {
            clienteId = uuidOuNulo(corpo.clienteId());
            if (clienteId == null) {
                erros.put("cliente", "Escolha um cliente válido");
            }
        } else {
            String cn = novo.nome() == null ? "" : novo.nome().trim();
            if (cn.isEmpty() || cn.length() > 120) {
                erros.put("clienteNome", "Informe o nome do cliente (até 120 caracteres)");
            }
            String ce = novo.email() == null ? "" : novo.email().trim();
            if (!ce.isEmpty() && !Validacao.emailValido(ce)) {
                erros.put("clienteEmail", "Informe um e-mail válido");
            }
            String ct = novo.telefone() == null ? "" : novo.telefone().trim();
            if (ct.length() > 30) {
                erros.put("clienteTelefone", "O telefone pode ter até 30 caracteres");
            }
        }
        Validacao.falharSeHouver(erros);

        OffsetDateTime agora = OffsetDateTime.now(clock);
        if (temId) {
            java.util.List<Object> existe = jdbc.query(
                    "select arquivado_em from cliente where id = ? and escritorio_id = ? for share",
                    (rs, n) -> rs.getObject("arquivado_em"),
                    clienteId,
                    escritorioId);
            if (existe.isEmpty()) {
                throw new ApiException(HttpStatus.NOT_FOUND, "cliente_invalido");
            }
            if (existe.get(0) != null) {
                throw new ApiException(HttpStatus.CONFLICT, "cliente_arquivado");
            }
        } else {
            clienteId = UUID.randomUUID();
            String ce = novo.email() == null ? "" : novo.email().trim();
            String ct = novo.telefone() == null ? "" : novo.telefone().trim();
            jdbc.update(
                    "insert into cliente (id, escritorio_id, nome, email, telefone, criado_em) values (?, ?, ?, ?, ?, ?)",
                    clienteId,
                    escritorioId,
                    novo.nome().trim(),
                    ce.isEmpty() ? null : ce,
                    ct.isEmpty() ? null : ct,
                    agora);
        }
        UUID id = UUID.randomUUID();
        jdbc.update(
                "insert into projeto (id, escritorio_id, cliente_id, nome, prazo, area_m2, etapa, criado_em,"
                        + " tipo, local, marco_rotulo) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                id,
                escritorioId,
                clienteId,
                nome,
                prazo,
                area,
                Etapa.BRIEFING.name(),
                agora,
                tipo.isEmpty() ? null : tipo,
                local.isEmpty() ? null : local,
                marco.isEmpty() ? "Entrega" : marco);
        return id;
    }
}
