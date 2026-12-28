package com.archmind.cotacoes;

import com.archmind.acesso.ApiException;
import com.archmind.acesso.UsuarioLogado;
import com.archmind.acesso.Validacao;
import com.archmind.projetos.ProjetoController;
import com.archmind.projetos.ProjetoServico;
import com.archmind.projetos.ProjetoServico.NovoCliente;
import com.archmind.projetos.ProjetoServico.NovoProjeto;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CotacaoController {

    // Assunto gravado pelo "Novo" quando só há o nome (TITULO_PEDIDO em dadosNovo.ts).
    private static final String TITULO_RESERVADO = "Pedido registrado à mão";

    public record Solicitante(String nome, String email, String telefone) {}

    public record Novo(
            Solicitante solicitante,
            String titulo,
            String descricao,
            BigDecimal areaM2,
            String inicioDesejado,
            String contatoPreferido,
            String canal,
            String idExterno) {}

    public record Prazo(String dia) {}

    public record Aceite(String prazo, BigDecimal areaM2) {}

    private static final Set<String> CANAIS =
            Set.of("FORMULARIO", "WHATSAPP", "EMAIL", "INSTAGRAM", "TELEFONE", "INDICACAO", "OUTRO");
    private static final List<String> ETAPAS = List.of("levantamento", "estudo", "anteprojeto", "executivo");
    private static final List<String> COLUNAS_VALOR =
            List.of("valor_levantamento", "valor_estudo", "valor_anteprojeto", "valor_executivo");
    private static final long VALOR_MAXIMO = 9999999999L;
    private static final String NAO_ENCONTRADA = "cotacao_nao_encontrada";
    private static final String SITUACAO_INVALIDA = "situacao_invalida";
    private static final BigDecimal AREA_MAXIMA = new BigDecimal("99999999.99");

    private static final String SELECT =
            """
            select id, titulo, descricao, solicitante_nome, solicitante_email, solicitante_telefone, area_m2,
                   inicio_desejado, contato_preferido, canal, id_externo, situacao, prazo_orcamento,
                   criado_em, enviado_em, aceito_em, projeto_id,
                   valor_levantamento, valor_estudo, valor_anteprojeto, valor_executivo
            from cotacao
            """;

    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final ProjetoServico projetos;

    public CotacaoController(JdbcTemplate jdbc, Clock clock, ProjetoServico projetos) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.projetos = projetos;
    }

    private static String instante(OffsetDateTime t) {
        return t == null ? null : t.toInstant().toString();
    }

    private static String dia(LocalDate d) {
        return d == null ? null : d.toString();
    }

    private static Map<String, Object> mapear(ResultSet rs, int n) throws SQLException {
        Map<String, Object> s = new LinkedHashMap<>();
        s.put("nome", rs.getString("solicitante_nome"));
        s.put("email", rs.getString("solicitante_email"));
        s.put("telefone", rs.getString("solicitante_telefone"));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", rs.getObject("id", UUID.class));
        m.put("titulo", rs.getString("titulo"));
        m.put("descricao", rs.getString("descricao"));
        m.put("solicitante", s);
        m.put("areaM2", rs.getBigDecimal("area_m2"));
        m.put("inicioDesejado", rs.getString("inicio_desejado"));
        m.put("contatoPreferido", rs.getString("contato_preferido"));
        m.put("canal", rs.getString("canal"));
        m.put("idExterno", rs.getString("id_externo"));
        m.put("situacao", rs.getString("situacao"));
        m.put("prazoOrcamento", dia(rs.getObject("prazo_orcamento", LocalDate.class)));
        m.put("criadoEm", instante(rs.getObject("criado_em", OffsetDateTime.class)));
        m.put("enviadoEm", instante(rs.getObject("enviado_em", OffsetDateTime.class)));
        m.put("aceitoEm", instante(rs.getObject("aceito_em", OffsetDateTime.class)));
        m.put("projetoId", rs.getObject("projeto_id", UUID.class));
        Map<String, Object> valores = new LinkedHashMap<>();
        Long total = null;
        for (int i = 0; i < ETAPAS.size(); i++) {
            long v = rs.getLong(COLUNAS_VALOR.get(i));
            Long valor = rs.wasNull() ? null : v;
            valores.put(ETAPAS.get(i), valor);
            if (valor != null) {
                total = (total == null ? 0 : total) + valor;
            }
        }
        m.put("valores", valores);
        m.put("totalCentavos", total);
        return m;
    }

    private static UUID idOu404(String id) {
        try {
            return UUID.fromString(id);
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new ApiException(HttpStatus.NOT_FOUND, NAO_ENCONTRADA);
        }
    }

    private Map<String, Object> buscar(UUID id, UUID escritorio) {
        List<Map<String, Object>> r =
                jdbc.query(SELECT + " where id = ? and escritorio_id = ?", CotacaoController::mapear, id, escritorio);
        if (r.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, NAO_ENCONTRADA);
        }
        return r.get(0);
    }

    private static String texto(String s) {
        if (s == null) {
            return null;
        }
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    private static LocalDate dataOuNula(String s) {
        try {
            return s == null ? null : LocalDate.parse(s.trim());
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    private static boolean areaInvalida(BigDecimal a) {
        return a.signum() <= 0 || a.stripTrailingZeros().scale() > 2 || a.compareTo(AREA_MAXIMA) > 0;
    }

    /** Muda a situação só se ainda estiver na anterior; 0 linhas = 409. */
    private void mudar(UUID id, UUID esc, String anterior, String nova, String extra, Object... args) {
        List<Object> p = new ArrayList<>(List.of(nova));
        p.addAll(List.of(args));
        p.add(id);
        p.add(esc);
        p.add(anterior);
        int n = jdbc.update(
                "update cotacao set situacao = ?" + extra + " where id = ? and escritorio_id = ? and situacao = ?",
                p.toArray());
        if (n == 0) {
            throw new ApiException(HttpStatus.CONFLICT, SITUACAO_INVALIDA);
        }
    }

    @GetMapping("/api/cotacoes")
    public List<Map<String, Object>> listar(@AuthenticationPrincipal UsuarioLogado u) {
        return jdbc.query(
                SELECT + " where escritorio_id = ? order by criado_em desc, id", CotacaoController::mapear, u.escritorioId());
    }

    @GetMapping("/api/cotacoes/{id}")
    public Map<String, Object> abrir(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        return buscar(idOu404(id), u.escritorioId());
    }

    @PostMapping(value = "/api/cotacoes", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> criar(
            @AuthenticationPrincipal UsuarioLogado u, @RequestBody Novo corpo) {
        Map<String, String> erros = Validacao.novo();
        Solicitante s = corpo.solicitante() == null ? new Solicitante(null, null, null) : corpo.solicitante();
        String nome = texto(s.nome());
        if (nome == null || nome.length() > 120) {
            erros.put("solicitanteNome", "Informe o nome de quem pediu (até 120 caracteres)");
        }
        String email = texto(s.email());
        if (email != null && !Validacao.emailValido(email)) {
            erros.put("solicitanteEmail", "Informe um e-mail válido");
        }
        String telefone = texto(s.telefone());
        if (telefone != null && telefone.length() > 30) {
            erros.put("solicitanteTelefone", "O telefone pode ter até 30 caracteres");
        }
        String titulo = texto(corpo.titulo());
        if (titulo == null || titulo.length() > 120) {
            erros.put("titulo", "Informe o título do pedido (até 120 caracteres)");
        }
        String descricao = texto(corpo.descricao());
        if (descricao != null && descricao.length() > 2000) {
            erros.put("descricao", "A descrição pode ter até 2000 caracteres");
        }
        BigDecimal area = corpo.areaM2();
        if (area != null && areaInvalida(area)) {
            erros.put("areaM2", "Informe uma área maior que zero, com até 2 casas decimais");
        }
        String inicio = texto(corpo.inicioDesejado());
        if (inicio != null && inicio.length() > 60) {
            erros.put("inicioDesejado", "Use até 60 caracteres");
        }
        String contato = texto(corpo.contatoPreferido());
        if (contato != null && contato.length() > 60) {
            erros.put("contatoPreferido", "Use até 60 caracteres");
        }
        if (corpo.canal() == null || !CANAIS.contains(corpo.canal())) {
            erros.put("canal", "Escolha o canal do pedido");
        }
        String idExterno = texto(corpo.idExterno());
        if (idExterno != null && idExterno.length() > 200) {
            erros.put("idExterno", "Use até 200 caracteres");
        }
        Validacao.falharSeHouver(erros);

        UUID id = UUID.randomUUID();
        try {
            jdbc.update(
                    """
                    insert into cotacao (id, escritorio_id, titulo, descricao, solicitante_nome, solicitante_email,
                        solicitante_telefone, area_m2, inicio_desejado, contato_preferido, canal, id_externo,
                        situacao, criado_em)
                    values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'NOVO', ?)
                    """,
                    id,
                    u.escritorioId(),
                    titulo,
                    descricao,
                    nome,
                    email,
                    telefone,
                    area,
                    inicio,
                    contato,
                    corpo.canal(),
                    idExterno,
                    OffsetDateTime.now(clock));
        } catch (DuplicateKeyException e) {
            throw new ApiException(HttpStatus.CONFLICT, "pedido_duplicado");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(buscar(id, u.escritorioId()));
    }

    @PutMapping(value = "/api/cotacoes/{id}/prazo", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> prazo(
            @AuthenticationPrincipal UsuarioLogado u, @PathVariable String id, @RequestBody Prazo corpo) {
        UUID uuid = idOu404(id);
        Map<String, Object> atual = buscar(uuid, u.escritorioId());
        String sit = (String) atual.get("situacao");
        if (!"NOVO".equals(sit) && !"A_ENVIAR".equals(sit)) {
            throw new ApiException(HttpStatus.CONFLICT, SITUACAO_INVALIDA);
        }
        LocalDate dia = dataOuNula(corpo == null ? null : corpo.dia());
        if (dia == null || dia.isBefore(Hoje.de(clock))) {
            throw ApiException.invalido(Map.of("dia", "Informe um dia de hoje em diante"));
        }
        mudar(uuid, u.escritorioId(), sit, "A_ENVIAR", ", prazo_orcamento = ?", dia);
        return buscar(uuid, u.escritorioId());
    }

    @PutMapping(value = "/api/cotacoes/{id}/valores", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> valores(
            @AuthenticationPrincipal UsuarioLogado u, @PathVariable String id, @RequestBody Map<String, Object> corpo) {
        UUID uuid = idOu404(id);
        String sit = (String) buscar(uuid, u.escritorioId()).get("situacao");
        if (!"NOVO".equals(sit) && !"A_ENVIAR".equals(sit)) {
            throw new ApiException(HttpStatus.CONFLICT, SITUACAO_INVALIDA);
        }
        Map<String, String> erros = Validacao.novo();
        Long[] v = new Long[ETAPAS.size()];
        for (int i = 0; i < v.length; i++) {
            Object o = corpo.get(ETAPAS.get(i));
            if (o == null) {
                continue;
            }
            boolean inteiro = o instanceof Integer || o instanceof Long || o instanceof java.math.BigInteger;
            if (inteiro && ((Number) o).longValue() >= 0 && ((Number) o).longValue() <= VALOR_MAXIMO
                    && (!(o instanceof java.math.BigInteger b) || b.bitLength() < 40)) {
                v[i] = ((Number) o).longValue();
            } else {
                erros.put(ETAPAS.get(i), "Informe um valor entre R$ 0,00 e R$ 99.999.999,99");
            }
        }
        Validacao.falharSeHouver(erros);
        int n = jdbc.update(
                "update cotacao set valor_levantamento = ?, valor_estudo = ?, valor_anteprojeto = ?,"
                        + " valor_executivo = ? where id = ? and escritorio_id = ?"
                        + " and situacao in ('NOVO', 'A_ENVIAR')",
                v[0],
                v[1],
                v[2],
                v[3],
                uuid,
                u.escritorioId());
        if (n == 0) {
            throw new ApiException(HttpStatus.CONFLICT, SITUACAO_INVALIDA);
        }
        return buscar(uuid, u.escritorioId());
    }

    @PostMapping("/api/cotacoes/{id}/enviado")
    public Map<String, Object> enviado(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        UUID uuid = idOu404(id);
        Map<String, Object> atual = buscar(uuid, u.escritorioId());
        if ("A_ENVIAR".equals(atual.get("situacao"))
                && (atual.get("totalCentavos") == null || (Long) atual.get("totalCentavos") <= 0)) {
            throw ApiException.invalido(Map.of("valores", "Informe ao menos um valor"));
        }
        mudar(uuid, u.escritorioId(), "A_ENVIAR", "AGUARDANDO", ", enviado_em = ?", OffsetDateTime.now(clock));
        return buscar(uuid, u.escritorioId());
    }

    @PostMapping("/api/cotacoes/{id}/recusar")
    public Map<String, Object> recusar(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        UUID uuid = idOu404(id);
        String sit = (String) buscar(uuid, u.escritorioId()).get("situacao");
        if ("ACEITO".equals(sit) || "RECUSADO".equals(sit)) {
            throw new ApiException(HttpStatus.CONFLICT, SITUACAO_INVALIDA);
        }
        mudar(uuid, u.escritorioId(), sit, "RECUSADO", "");
        return buscar(uuid, u.escritorioId());
    }

    @PutMapping(value = "/api/cotacoes/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> editar(
            @AuthenticationPrincipal UsuarioLogado u, @PathVariable String id, @RequestBody Map<String, Object> corpo) {
        UUID uuid = idOu404(id);
        String sit = (String) buscar(uuid, u.escritorioId()).get("situacao");
        if (!"NOVO".equals(sit) && !"A_ENVIAR".equals(sit) && !"AGUARDANDO".equals(sit)) {
            throw new ApiException(HttpStatus.CONFLICT, SITUACAO_INVALIDA);
        }
        Map<String, String> erros = Validacao.novo();
        List<String> sets = new ArrayList<>();
        List<Object> args = new ArrayList<>();
        textoOpcional(corpo, "titulo", "titulo", 120, true, "Informe o título do pedido (até 120 caracteres)", erros, sets, args);
        textoOpcional(corpo, "descricao", "descricao", 2000, false, "A descrição pode ter até 2000 caracteres", erros, sets, args);
        textoOpcional(corpo, "inicioDesejado", "inicio_desejado", 60, false, "Use até 60 caracteres", erros, sets, args);
        textoOpcional(corpo, "contatoPreferido", "contato_preferido", 60, false, "Use até 60 caracteres", erros, sets, args);
        if (corpo.containsKey("canal")) {
            Object v = corpo.get("canal");
            if (v instanceof String s && CANAIS.contains(s)) {
                sets.add("canal = ?");
                args.add(s);
            } else {
                erros.put("canal", "Escolha o canal do pedido");
            }
        }
        if (corpo.containsKey("areaM2")) {
            Object v = corpo.get("areaM2");
            BigDecimal area = v instanceof Number n ? new BigDecimal(n.toString()) : null;
            if (v == null || (area != null && !areaInvalida(area))) {
                sets.add("area_m2 = ?");
                args.add(area);
            } else {
                erros.put("areaM2", "Informe uma área maior que zero, com até 2 casas decimais");
            }
        }
        if (corpo.get("solicitante") instanceof Map<?, ?> sol) {
            @SuppressWarnings("unchecked")
            Map<String, Object> s = (Map<String, Object>) sol;
            Map<String, String> e2 = Validacao.novo();
            textoOpcional(s, "email", "solicitante_email", 254, false, "Informe um e-mail válido", e2, sets, args);
            textoOpcional(s, "telefone", "solicitante_telefone", 30, false, "O telefone pode ter até 30 caracteres", e2, sets, args);
            if (e2.containsKey("email")) {
                erros.put("solicitanteEmail", e2.get("email"));
            }
            if (e2.containsKey("telefone")) {
                erros.put("solicitanteTelefone", e2.get("telefone"));
            }
            if (s.get("email") instanceof String em && !em.isBlank() && !Validacao.emailValido(em.trim())) {
                erros.put("solicitanteEmail", "Informe um e-mail válido");
            }
        }
        Validacao.falharSeHouver(erros);
        if (sets.isEmpty()) {
            throw ApiException.invalido(Map.of("pedido", "Informe ao menos um dado do pedido"));
        }
        args.add(uuid);
        args.add(u.escritorioId());
        int n = jdbc.update(
                "update cotacao set " + String.join(", ", sets) + " where id = ? and escritorio_id = ?"
                        + " and situacao in ('NOVO', 'A_ENVIAR', 'AGUARDANDO')",
                args.toArray());
        if (n == 0) {
            throw new ApiException(HttpStatus.CONFLICT, SITUACAO_INVALIDA);
        }
        return buscar(uuid, u.escritorioId());
    }

    private static void textoOpcional(
            Map<String, Object> corpo,
            String chave,
            String coluna,
            int max,
            boolean obrigatorio,
            String msg,
            Map<String, String> erros,
            List<String> sets,
            List<Object> args) {
        if (!corpo.containsKey(chave)) {
            return;
        }
        Object v = corpo.get(chave);
        String t = v == null ? null : v instanceof String s ? texto(s) : "";
        boolean invalido = (v != null && !(v instanceof String)) || (t != null && t.length() > max) || (obrigatorio && t == null);
        if (invalido) {
            erros.put(chave, msg);
            return;
        }
        sets.add(coluna + " = ?");
        args.add(t);
    }

    /** O assunto vira o tipo do projeto; o texto reservado de um pedido sem assunto não. */
    private static String tipoDoProjeto(String titulo) {
        if (titulo == null || TITULO_RESERVADO.equals(titulo)) {
            return null;
        }
        return titulo.length() > 60 ? titulo.substring(0, 60).trim() : titulo;
    }

    @Transactional
    @PostMapping("/api/cotacoes/{id}/aceitar")
    public ResponseEntity<Map<String, Object>> aceitar(
            @AuthenticationPrincipal UsuarioLogado u,
            @PathVariable String id,
            @RequestBody(required = false) Aceite corpoOuNulo) {
        Aceite corpo = corpoOuNulo == null ? new Aceite(null, null) : corpoOuNulo;
        UUID uuid = idOu404(id);
        Map<String, Object> c = buscar(uuid, u.escritorioId());
        if (!"AGUARDANDO".equals(c.get("situacao"))) {
            throw new ApiException(HttpStatus.CONFLICT, SITUACAO_INVALIDA);
        }
        BigDecimal area = corpo.areaM2() != null ? corpo.areaM2() : (BigDecimal) c.get("areaM2");
        String prazo = texto(corpo.prazo());
        Map<String, String> erros = Validacao.novo();
        if (prazo != null && dataOuNula(prazo) == null) {
            erros.put("prazo", "Informe um prazo válido");
        }
        if (area != null && areaInvalida(area)) {
            erros.put("areaM2", "Informe uma área maior que zero, com até 2 casas decimais");
        }
        Validacao.falharSeHouver(erros);

        mudar(uuid, u.escritorioId(), "AGUARDANDO", "ACEITO", ", aceito_em = ?", OffsetDateTime.now(clock));
        @SuppressWarnings("unchecked")
        Map<String, Object> sol = (Map<String, Object>) c.get("solicitante");
        UUID projetoId = projetos.criar(
                u.escritorioId(),
                new NovoProjeto(
                        (String) sol.get("nome"),
                        prazo,
                        area,
                        null,
                        new NovoCliente((String) sol.get("nome"), (String) sol.get("email"), (String) sol.get("telefone")),
                        tipoDoProjeto((String) c.get("titulo")),
                        null,
                        null),
                true);
        jdbc.update(
                "update cotacao set projeto_id = ? where id = ? and escritorio_id = ?",
                projetoId,
                uuid,
                u.escritorioId());
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("cotacao", buscar(uuid, u.escritorioId()));
        r.put("projeto", ProjetoController.projetoJson(jdbc, projetoId, u.escritorioId()));
        return ResponseEntity.status(HttpStatus.CREATED).body(r);
    }

    @GetMapping("/api/avisos")
    public List<Map<String, Object>> avisos(@AuthenticationPrincipal UsuarioLogado u) {
        if (!"TITULAR".equals(u.papel())) {
            return List.of();
        }
        LocalDate hoje = Hoje.de(clock);
        List<Map<String, Object>> atrasados = new ArrayList<>();
        List<Map<String, Object>> aVencer = new ArrayList<>();
        List<Map<String, Object>> novas = new ArrayList<>();
        List<Map<String, Object>> todas = jdbc.query(
                SELECT + " where escritorio_id = ? and (situacao = 'NOVO' or (situacao = 'A_ENVIAR' and prazo_orcamento <= ?))"
                        + " order by prazo_orcamento, criado_em desc, id",
                CotacaoController::mapear,
                u.escritorioId(),
                hoje.plusDays(1));
        for (Map<String, Object> c : todas) {
            Map<String, Object> a = new LinkedHashMap<>();
            @SuppressWarnings("unchecked")
            Map<String, Object> sol = (Map<String, Object>) c.get("solicitante");
            String tipo;
            if ("NOVO".equals(c.get("situacao"))) {
                tipo = "NOVA_SOLICITACAO";
            } else if (LocalDate.parse((String) c.get("prazoOrcamento")).isBefore(hoje)) {
                tipo = "ORCAMENTO_ATRASADO";
            } else {
                tipo = "ORCAMENTO_A_VENCER";
            }
            a.put("tipo", tipo);
            a.put("cotacaoId", c.get("id"));
            a.put("solicitante", sol.get("nome"));
            a.put("dia", "NOVA_SOLICITACAO".equals(tipo) ? null : c.get("prazoOrcamento"));
            a.put("quando", "NOVA_SOLICITACAO".equals(tipo) ? c.get("criadoEm") : c.get("prazoOrcamento"));
            switch (tipo) {
                case "ORCAMENTO_ATRASADO" -> atrasados.add(a);
                case "ORCAMENTO_A_VENCER" -> aVencer.add(a);
                default -> novas.add(a);
            }
        }
        Comparator<Map<String, Object>> porDia = Comparator.comparing(m -> (String) m.get("dia"));
        atrasados.sort(porDia);
        aVencer.sort(porDia);
        novas.sort(Comparator.comparing((Map<String, Object> m) -> (String) m.get("quando")).reversed());
        List<Map<String, Object>> r = new ArrayList<>(atrasados);
        r.addAll(aVencer);
        r.addAll(novas);
        return r;
    }
}
