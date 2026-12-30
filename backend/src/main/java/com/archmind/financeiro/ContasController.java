package com.archmind.financeiro;

import com.archmind.acesso.ApiException;
import com.archmind.acesso.UsuarioLogado;
import com.archmind.acesso.Validacao;
import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ContasController {

    private static final long VALOR_MAXIMO = 999_999_999L;

    private static final String SELECT =
            """
            select c.id, c.tipo, c.descricao, c.contraparte, c.valor_centavos, c.vencimento, c.baixa_em, c.numero, c.total,
                   p.id as p_id, p.nome as p_nome, cl.nome as cl_nome,
                   n.numero as n_numero, n.registrada_em as n_em, n.pdf_chave as n_pdf
            from conta c
            left join projeto p on p.id = c.projeto_id and p.escritorio_id = c.escritorio_id
            left join cliente cl on cl.id = p.cliente_id and cl.escritorio_id = c.escritorio_id
            left join nota_fiscal n on n.conta_id = c.id and n.escritorio_id = c.escritorio_id
            """;

    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final com.archmind.projetos.ProjetoServico projetos;

    public ContasController(JdbcTemplate jdbc, Clock clock, com.archmind.projetos.ProjetoServico projetos) {
        this.projetos = projetos;
        this.jdbc = jdbc;
        this.clock = clock;
    }

    private static Map<String, Object> mapear(java.sql.ResultSet rs, int n) throws java.sql.SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", rs.getObject("id", UUID.class));
        m.put("tipo", rs.getString("tipo"));
        m.put("descricao", rs.getString("descricao"));
        String contraparte = rs.getString("contraparte");
        m.put("contraparte", contraparte);
        String cliente = rs.getString("cl_nome");
        m.put("nome", contraparte != null ? contraparte : cliente != null ? cliente : rs.getString("descricao"));
        m.put("valorCentavos", rs.getLong("valor_centavos"));
        m.put("vencimento", rs.getObject("vencimento", LocalDate.class).toString());
        m.put("baixada", rs.getObject("baixa_em") != null);
        UUID pid = rs.getObject("p_id", UUID.class);
        if (pid == null) {
            m.put("projeto", null);
        } else {
            Map<String, Object> p = new LinkedHashMap<>();
            p.put("id", pid);
            p.put("nome", rs.getString("p_nome"));
            p.put("cliente", rs.getString("cl_nome"));
            m.put("projeto", p);
        }
        int numero = rs.getInt("numero");
        if (rs.wasNull()) {
            m.put("parcela", null);
        } else {
            m.put("parcela", Map.of("numero", numero, "total", rs.getInt("total")));
        }
        String notaNumero = rs.getString("n_numero");
        if (notaNumero == null) {
            m.put("nota", null);
        } else {
            Map<String, Object> nota = new LinkedHashMap<>();
            nota.put("numero", notaNumero);
            nota.put(
                    "registradaEm",
                    rs.getObject("n_em", OffsetDateTime.class).toInstant().toString());
            nota.put("temPdf", rs.getString("n_pdf") != null);
            m.put("nota", nota);
        }
        return m;
    }

    private static UUID uuidOuNulo(String s) {
        try {
            return UUID.fromString(s);
        } catch (IllegalArgumentException | NullPointerException e) {
            return null;
        }
    }

    private static UUID idOu404(String id) {
        UUID uuid = uuidOuNulo(id);
        if (uuid == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "conta_nao_encontrada");
        }
        return uuid;
    }

    private Map<String, Object> buscar(UUID id, UUID escritorio) {
        List<Map<String, Object>> r =
                jdbc.query(SELECT + " where c.id = ? and c.escritorio_id = ?", ContasController::mapear, id, escritorio);
        if (r.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "conta_nao_encontrada");
        }
        return r.get(0);
    }

    @GetMapping("/api/contas")
    public List<Map<String, Object>> listar(@AuthenticationPrincipal UsuarioLogado u) {
        return jdbc.query(
                SELECT + " where c.escritorio_id = ? order by c.vencimento, c.criado_em, c.numero, c.id",
                ContasController::mapear,
                u.escritorioId());
    }

    @PostMapping(value = "/api/contas", consumes = MediaType.APPLICATION_JSON_VALUE)
    @Transactional
    public ResponseEntity<List<Map<String, Object>>> criar(
            @AuthenticationPrincipal UsuarioLogado u, @RequestBody Map<String, Object> corpo) {
        Map<String, String> erros = Validacao.novo();

        String tipo = corpo.get("tipo") instanceof String s ? s : null;
        if (!"PAGAR".equals(tipo) && !"RECEBER".equals(tipo)) {
            erros.put("tipo", "Escolha a pagar ou a receber");
        }
        String descricao = corpo.get("descricao") instanceof String s ? s.trim() : "";
        if (descricao.isEmpty() || descricao.length() > 200) {
            erros.put("descricao", "Informe a descrição (até 200 caracteres)");
        }
        String contraparte = corpo.get("contraparte") instanceof String s ? s.trim() : "";
        if (contraparte.length() > 120) {
            erros.put("contraparte", "Informe até 120 caracteres");
        }
        if (contraparte.isEmpty()) {
            contraparte = null;
        }
        long valor = 0;
        Object v = corpo.get("valorCentavos");
        if (v instanceof Integer || v instanceof Long) {
            valor = ((Number) v).longValue();
        }
        if (valor < 1 || valor > VALOR_MAXIMO) {
            erros.put("valorCentavos", "Informe um valor entre R$ 0,01 e R$ 9.999.999,99");
            valor = 0;
        }
        LocalDate vencimento = null;
        if (corpo.get("vencimento") instanceof String s) {
            try {
                vencimento = LocalDate.parse(s.trim());
            } catch (DateTimeParseException e) {
                // erro abaixo
            }
        }
        if (vencimento == null) {
            erros.put("vencimento", "Informe um vencimento válido");
        }
        UUID projetoId = null;
        if (corpo.get("projetoId") != null) {
            projetoId = corpo.get("projetoId") instanceof String s ? uuidOuNulo(s) : null;
            if (projetoId == null) {
                erros.put("projetoId", "Escolha um projeto válido");
            }
        }
        String modo = null;
        int quantidade = 1;
        if (corpo.get("repeticao") != null) {
            if (corpo.get("repeticao") instanceof Map<?, ?> r) {
                modo = r.get("modo") instanceof String s ? s : null;
                if (!"PARCELADA".equals(modo) && !"MENSAL".equals(modo)) {
                    erros.put("repeticao", "Escolha parcelado ou todo mês");
                }
                if (r.get("quantidade") instanceof Integer q && q >= 2 && q <= 60) {
                    quantidade = q;
                } else {
                    erros.put("quantidade", "Informe de 2 a 60 meses");
                }
                if ("PARCELADA".equals(modo) && valor > 0 && quantidade >= 2 && valor < quantidade) {
                    erros.put("valorCentavos", "O valor precisa dar ao menos 1 centavo por parcela");
                }
            } else {
                erros.put("repeticao", "Escolha parcelado ou todo mês");
            }
        }
        Validacao.falharSeHouver(erros);

        UUID esc = u.escritorioId();
        if (projetoId != null) {
            Integer existe = jdbc.queryForObject(
                    "select count(*) from projeto where id = ? and escritorio_id = ?", Integer.class, projetoId, esc);
            if (existe == null || existe == 0) {
                throw new ApiException(HttpStatus.NOT_FOUND, "projeto_invalido");
            }
            projetos.exigirAtivo(projetoId, esc, null);
        }

        OffsetDateTime agora = OffsetDateTime.now(clock);
        List<UUID> ids = new ArrayList<>();
        UUID serie = modo == null ? null : UUID.randomUUID();
        for (int i = 0; i < quantidade; i++) {
            long valorConta = valor;
            if ("PARCELADA".equals(modo)) {
                valorConta = valor / quantidade;
                if (i == quantidade - 1) {
                    valorConta += valor % quantidade;
                }
            }
            UUID id = UUID.randomUUID();
            ids.add(id);
            jdbc.update(
                    "insert into conta (id, escritorio_id, projeto_id, serie_id, numero, total, tipo, descricao,"
                            + " contraparte, valor_centavos, vencimento, criado_em)"
                            + " values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    id,
                    esc,
                    projetoId,
                    serie,
                    modo == null ? null : i + 1,
                    modo == null ? null : quantidade,
                    tipo,
                    descricao,
                    contraparte,
                    valorConta,
                    vencimento.plusMonths(i),
                    agora);
        }
        List<Map<String, Object>> criadas = new ArrayList<>();
        for (UUID id : ids) {
            criadas.add(buscar(id, esc));
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(criadas);
    }

    /** Trava a linha da conta (do escritório) e recusa com 409 se houver nota registrada. */
    private void travarSemNota(UUID id, UUID esc) {
        List<UUID> achada = jdbc.query(
                "select id from conta where id = ? and escritorio_id = ? for update",
                (rs, n) -> rs.getObject("id", UUID.class),
                id,
                esc);
        if (achada.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "conta_nao_encontrada");
        }
        Integer notas = jdbc.queryForObject(
                "select count(*) from nota_fiscal where conta_id = ? and escritorio_id = ?", Integer.class, id, esc);
        if (notas != null && notas > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "conta_com_nota");
        }
    }

    @PatchMapping(value = "/api/contas/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    @Transactional
    public Map<String, Object> alterar(
            @AuthenticationPrincipal UsuarioLogado u,
            @PathVariable String id,
            @RequestBody Map<String, Object> corpo) {
        if (!(corpo.get("baixada") instanceof Boolean baixada)) {
            Map<String, String> erros = Validacao.novo();
            erros.put("baixada", "Informe verdadeiro ou falso");
            throw ApiException.invalido(erros);
        }
        UUID uuid = idOu404(id);
        UUID esc = u.escritorioId();
        buscar(uuid, esc);
        if (baixada) {
            jdbc.update(
                    "update conta set baixa_em = ? where id = ? and escritorio_id = ? and baixa_em is null",
                    OffsetDateTime.now(clock),
                    uuid,
                    esc);
        } else {
            travarSemNota(uuid, esc);
            jdbc.update("update conta set baixa_em = null where id = ? and escritorio_id = ?", uuid, esc);
        }
        return buscar(uuid, esc);
    }

    @DeleteMapping("/api/contas/{id}")
    @Transactional
    public ResponseEntity<Void> excluir(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        UUID uuid = idOu404(id);
        travarSemNota(uuid, u.escritorioId());
        jdbc.update("delete from conta where id = ? and escritorio_id = ?", uuid, u.escritorioId());
        return ResponseEntity.noContent().build();
    }
}
