package com.archmind.instagram;

import com.archmind.acesso.ApiException;
import com.archmind.acesso.UsuarioLogado;
import com.archmind.acesso.Validacao;
import com.archmind.cotacoes.Hoje;
import com.archmind.estudio.EstudioController;
import java.math.BigInteger;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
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
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@RestController
public class InstagramController {

    private static final long MAXIMO = 999_999_999L;
    private static final String MSG_NUMERO = "Informe um número inteiro de 0 a 999.999.999";
    private static final Set<String> FORMATOS = Set.of("VIDEO", "CARROSSEL", "FOTO");
    private static final String[] CHAVES = {"visualizacoes", "seguidores", "interacoes", "visitasPerfil"};

    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final TransactionTemplate tx;
    private final JsonMapper json;
    private final ConexaoInstagram conexao;

    public InstagramController(
            JdbcTemplate jdbc, Clock clock, TransactionTemplate tx, JsonMapper json, ConexaoInstagram conexao) {
        this.conexao = conexao;
        this.jdbc = jdbc;
        this.clock = clock;
        this.tx = tx;
        this.json = json;
    }

    private static Long numeroOuNulo(ResultSet rs, String coluna) throws SQLException {
        long v = rs.getLong(coluna);
        return rs.wasNull() ? null : v;
    }

    private LocalDate semanaAtual() {
        return Hoje.de(clock).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    private static UUID uuidOu404(String id, String erro) {
        try {
            return UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            throw new ApiException(HttpStatus.NOT_FOUND, erro);
        }
    }

    private static Map<String, Object> semanaVazia(LocalDate inicio) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("inicio", inicio.toString());
        m.put("fim", inicio.plusDays(6).toString());
        m.put("visualizacoes", null);
        m.put("seguidores", null);
        m.put("interacoes", null);
        m.put("visitasPerfil", null);
        m.put("fonte", "MANUAL");
        Map<String, Object> fontes = new LinkedHashMap<>();
        for (String c : CHAVES) {
            fontes.put(c, null);
        }
        m.put("fontes", fontes);
        return m;
    }

    private List<Map<String, Object>> quatroSemanas(UUID esc) {
        LocalDate atual = semanaAtual();
        LocalDate primeira = atual.minusWeeks(3);
        Map<String, Map<String, Object>> gravadas = new LinkedHashMap<>();
        for (Map<String, Object> s : LeituraInstagram.semanas(jdbc, esc, primeira, atual, 4)) {
            gravadas.put((String) s.get("inicio"), s);
        }
        List<Map<String, Object>> r = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            LocalDate ini = primeira.plusWeeks(i);
            r.add(gravadas.getOrDefault(ini.toString(), semanaVazia(ini)));
        }
        return r;
    }

    private static Long somar(List<Map<String, Object>> semanas, String chave) {
        Long total = null;
        for (Map<String, Object> s : semanas) {
            Long v = (Long) s.get(chave);
            if (v != null) {
                total = (total == null ? 0 : total) + v;
            }
        }
        return total;
    }

    private static Map<String, Object> conta(List<Map<String, Object>> semanas) {
        Long ultimo = null;
        Long anterior = null;
        for (int i = semanas.size() - 1; i >= 0; i--) {
            Long s = (Long) semanas.get(i).get("seguidores");
            if (s != null) {
                if (ultimo == null) {
                    ultimo = s;
                } else {
                    anterior = s;
                    break;
                }
            }
        }
        Map<String, Object> c = new LinkedHashMap<>();
        c.put("seguidores", ultimo);
        c.put("seguidoresDiferenca", ultimo != null && anterior != null ? ultimo - anterior : null);
        c.put("visualizacoes", somar(semanas, "visualizacoes"));
        c.put("interacoes", somar(semanas, "interacoes"));
        c.put("visitasPerfil", somar(semanas, "visitasPerfil"));
        return c;
    }

    private List<Map<String, Object>> publicacoes(UUID esc, int limite) {
        return jdbc.query(
                """
                select id, titulo, formato, publicada_em, visualizacoes, fonte from instagram_publicacao
                where escritorio_id = ? order by visualizacoes desc, publicada_em desc, id limit ?
                """,
                InstagramController::publicacao,
                esc,
                limite);
    }

    private static Map<String, Object> publicacao(ResultSet rs, int n) throws SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", rs.getObject("id", UUID.class));
        m.put("titulo", rs.getString("titulo"));
        m.put("formato", rs.getString("formato"));
        m.put("publicadaEm", rs.getObject("publicada_em", LocalDate.class).toString());
        m.put("visualizacoes", rs.getLong("visualizacoes"));
        m.put("fonte", rs.getString("fonte"));
        m.put("apagavel", !"API".equals(rs.getString("fonte")));
        return m;
    }

    private Map<String, Object> roteiro(UUID id, UUID esc) {
        List<Map<String, Object>> r = roteiros(esc, id);
        if (r.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "roteiro_nao_encontrado");
        }
        return r.get(0);
    }

    private List<Map<String, Object>> roteiros(UUID esc, UUID so) {
        List<Map<String, Object>> lista = jdbc.query(
                "select id, titulo, formato, tarefa_id, fonte from instagram_roteiro where escritorio_id = ? "
                        + (so == null ? "" : "and id = ? ") + "order by criado_em desc, id",
                (rs, n) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", rs.getObject("id", UUID.class));
                    m.put("titulo", rs.getString("titulo"));
                    m.put("formato", rs.getString("formato"));
                    m.put("cenas", new ArrayList<Map<String, Object>>());
                    m.put("tarefaId", rs.getObject("tarefa_id", UUID.class));
                    m.put("fonte", rs.getString("fonte"));
                    return m;
                },
                so == null ? new Object[] {esc} : new Object[] {esc, so});
        for (Map<String, Object> m : lista) {
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> cenas = (List<Map<String, Object>>) m.get("cenas");
            jdbc.query(
                    "select quando, texto from instagram_cena where roteiro_id = ? order by ordem",
                    (ResultSet rs) -> {
                        Map<String, Object> c = new LinkedHashMap<>();
                        c.put("quando", rs.getString("quando"));
                        c.put("texto", rs.getString("texto"));
                        cenas.add(c);
                    },
                    m.get("id"));
        }
        return lista;
    }

    @GetMapping("/api/instagram")
    public Map<String, Object> ver(@AuthenticationPrincipal UsuarioLogado u) {
        UUID esc = u.escritorioId();
        List<Map<String, Object>> semanas = quatroSemanas(esc);
        List<Map<String, Object>> pubs = publicacoes(esc, 3);
        List<Map<String, Object>> rots = roteiros(esc, null);
        Integer semanasGravadas = jdbc.queryForObject(
                "select count(*) from instagram_semana where escritorio_id = ?", Integer.class, esc);
        Integer totalPubs = jdbc.queryForObject(
                "select count(*) from instagram_publicacao where escritorio_id = ?", Integer.class, esc);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("conexao", conexao.ver(esc));
        m.put("semanas", semanas);
        m.put("conta", conta(semanas));
        m.put("publicacoes", pubs);
        m.put("roteiros", rots);
        m.put("sugestao", sugestao(esc));
        m.put("vazio", semanasGravadas == 0 && totalPubs == 0 && rots.isEmpty());
        return m;
    }

    private static final String SELECT_SUGESTAO =
            """
            select id, estado, passo, erro, rodada, pedido, resultado::text as resultado, comentario
            from trabalho_agente where escritorio_id = ? and agente = 'instagram'
            """;

    /** O pedido mais novo, ou nulo se não há nenhum ou se o mais novo já virou roteiro (falha antiga não volta). */
    private Map<String, Object> sugestao(UUID esc) {
        return jdbc
                .query(
                        SELECT_SUGESTAO + " order by criado_em desc, id limit 1",
                        (rs, n) -> "APROVADO".equals(rs.getString("estado")) ? Map.<String, Object>of() : sugestao(rs),
                        esc)
                .stream()
                .filter(m -> !m.isEmpty())
                .findFirst()
                .orElse(null);
    }

    private Map<String, Object> sugestao(ResultSet rs) throws SQLException {
        String estado = rs.getString("estado");
        String pedido = rs.getString("pedido");
        String prefixo = RoteirosDoAgente.PREFIXO_PEDIDO + ": ";
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", rs.getObject("id", UUID.class));
        m.put("estado", estado);
        m.put("passo", rs.getString("passo"));
        m.put("erro", rs.getString("erro"));
        m.put("rodada", rs.getInt("rodada"));
        m.put("assunto", pedido.startsWith(prefixo) ? pedido.substring(prefixo.length()) : null);
        List<OffsetDateTime> sinal =
                jdbc.query("select visto_em from estudio_sinal", (r, n) -> r.getObject(1, OffsetDateTime.class));
        m.put(
                "ligado",
                !sinal.isEmpty()
                        && sinal.get(0).isAfter(OffsetDateTime.now(clock).minus(EstudioController.SINAL_VALIDO)));
        List<Map<String, Object>> ideias = new ArrayList<>();
        String resultado = rs.getString("resultado");
        if ("PRONTO".equals(estado) && resultado != null) {
            int n = 1;
            for (JsonNode r : json.readTree(resultado).path("roteiros")) {
                Map<String, Object> i = new LinkedHashMap<>();
                i.put("n", n++);
                i.put("titulo", r.path("titulo").asString());
                i.put("formato", r.path("formato").asString());
                i.put("motivo", r.path("motivo").asString());
                List<Map<String, Object>> cenas = new ArrayList<>();
                for (JsonNode c : r.path("cenas")) {
                    Map<String, Object> cena = new LinkedHashMap<>();
                    cena.put("quando", c.path("quando").asString());
                    cena.put("texto", c.path("texto").asString());
                    cenas.add(cena);
                }
                i.put("cenas", cenas);
                ideias.add(i);
            }
        }
        m.put("ideias", "PRONTO".equals(estado) ? ideias : null);
        return m;
    }

    private Map<String, Object> sugestaoDe(UUID id, UUID esc) {
        return jdbc
                .query(SELECT_SUGESTAO + " and id = ?", (rs, n) -> sugestao(rs), esc, id)
                .stream()
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "sugestao_nao_encontrada"));
    }

    private static ApiException emAndamento() {
        return new ApiException(HttpStatus.CONFLICT, "sugestao_em_andamento");
    }

    @PostMapping(value = "/api/instagram/sugestoes", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> pedirSugestao(
            @AuthenticationPrincipal UsuarioLogado u, @RequestBody(required = false) Map<String, Object> corpo) {
        Object bruto = corpo == null ? null : corpo.get("assunto");
        String assunto = bruto instanceof String s ? s.trim() : "";
        if (bruto != null && !(bruto instanceof String) || assunto.length() > 300) {
            throw ApiException.invalido(Map.of("assunto", "Escreva até 300 caracteres"));
        }
        UUID esc = u.escritorioId();
        boolean aberto = jdbc.queryForObject(
                """
                select exists (select 1 from trabalho_agente where escritorio_id = ? and agente = 'instagram'
                               and estado in ('ANDANDO', 'PRONTO', 'DEVOLVIDO'))
                """,
                Boolean.class,
                esc);
        if (aberto) {
            throw emAndamento();
        }
        UUID id = UUID.randomUUID();
        try {
            jdbc.update(
                    """
                    insert into trabalho_agente (id, escritorio_id, projeto_id, agente, pedido, passo, criado_por, criado_em)
                    values (?, ?, null, 'instagram', ?, 'Lendo os dados do escritório', ?, ?)
                    """,
                    id,
                    esc,
                    assunto.isEmpty() ? RoteirosDoAgente.PREFIXO_PEDIDO : RoteirosDoAgente.PREFIXO_PEDIDO + ": " + assunto,
                    u.id(),
                    OffsetDateTime.now(clock));
        } catch (DuplicateKeyException e) {
            // Dois pedidos juntos: o índice do banco deixa passar só um
            throw emAndamento();
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(sugestaoDe(id, esc));
    }

    @PostMapping(value = "/api/instagram/sugestoes/{id}/aprovar", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> aprovarSugestao(
            @AuthenticationPrincipal UsuarioLogado u,
            @PathVariable String id,
            @RequestBody(required = false) Map<String, Object> corpo) {
        UUID sid = uuidOu404(id, "sugestao_nao_encontrada");
        UUID esc = u.escritorioId();
        List<Integer> marcadas = new ArrayList<>();
        if (corpo != null && corpo.get("ideias") instanceof List<?> lista) {
            for (Object o : lista) {
                if (o instanceof Integer i && !marcadas.contains(i)) {
                    marcadas.add(i);
                } else {
                    marcadas.clear();
                    marcadas.add(-1);
                    break;
                }
            }
        }
        List<UUID> criados = new ArrayList<>();
        tx.executeWithoutResult(s -> {
            List<String[]> t = jdbc.query(
                    SELECT_SUGESTAO + " and id = ? for update",
                    (rs, n) -> new String[] {rs.getString("estado"), rs.getString("resultado")},
                    esc,
                    sid);
            if (t.isEmpty()) {
                throw new ApiException(HttpStatus.NOT_FOUND, "sugestao_nao_encontrada");
            }
            if (!"PRONTO".equals(t.get(0)[0])) {
                throw new ApiException(HttpStatus.CONFLICT, "estado_mudou");
            }
            JsonNode roteiros = json.readTree(t.get(0)[1]).path("roteiros");
            if (marcadas.isEmpty()
                    || marcadas.size() > 3
                    || marcadas.stream().anyMatch(n -> n < 1 || n > roteiros.size())) {
                throw ApiException.invalido(Map.of("ideias", "Marque ao menos uma ideia"));
            }
            OffsetDateTime agora = OffsetDateTime.now(clock);
            for (int n : marcadas.stream().sorted().toList()) {
                JsonNode r = roteiros.get(n - 1);
                UUID rid = UUID.randomUUID();
                // A primeira ideia fica no topo da lista, que ordena pelo mais novo
                jdbc.update(
                        """
                        insert into instagram_roteiro (id, escritorio_id, titulo, formato, fonte, criado_em)
                        values (?, ?, ?, ?, 'AGENTE', ?)
                        """,
                        rid,
                        esc,
                        r.path("titulo").asString().trim(),
                        r.path("formato").asString().trim(),
                        agora.plusNanos((4 - n) * 1000L));
                int ordem = 0;
                for (JsonNode c : r.path("cenas")) {
                    jdbc.update(
                            "insert into instagram_cena (roteiro_id, ordem, quando, texto, fonte)"
                                    + " values (?, ?, ?, ?, 'AGENTE')",
                            rid,
                            ordem++,
                            c.path("quando").asString().trim(),
                            c.path("texto").asString().trim());
                }
                criados.add(rid);
            }
            jdbc.update("update trabalho_agente set estado = 'APROVADO' where id = ?", sid);
        });
        List<Map<String, Object>> saida = new ArrayList<>();
        for (UUID rid : criados) {
            saida.add(roteiro(rid, esc));
        }
        return Map.of("roteiros", saida);
    }

    @PostMapping(value = "/api/instagram/sugestoes/{id}/devolver", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> devolverSugestao(
            @AuthenticationPrincipal UsuarioLogado u,
            @PathVariable String id,
            @RequestBody(required = false) Map<String, Object> corpo) {
        UUID sid = uuidOu404(id, "sugestao_nao_encontrada");
        UUID esc = u.escritorioId();
        String comentario = corpo != null && corpo.get("comentario") instanceof String s ? s.trim() : "";
        if (comentario.isEmpty() || comentario.length() > 4000) {
            throw ApiException.invalido(Map.of("comentario", "Escreva o que o agente deve mudar"));
        }
        tx.executeWithoutResult(s -> {
            List<String> estado = jdbc.query(
                    SELECT_SUGESTAO + " and id = ? for update", (rs, n) -> rs.getString("estado"), esc, sid);
            if (estado.isEmpty()) {
                throw new ApiException(HttpStatus.NOT_FOUND, "sugestao_nao_encontrada");
            }
            if (!"PRONTO".equals(estado.get(0))) {
                throw new ApiException(HttpStatus.CONFLICT, "estado_mudou");
            }
            EstudioController.devolverTrabalho(jdbc, sid, comentario, null);
        });
        return sugestaoDe(sid, esc);
    }

    private static Long numero(Map<String, Object> corpo, String chave, Map<String, String> erros) {
        Object v = corpo.get(chave);
        if (v == null) {
            return null;
        }
        long n;
        if (v instanceof Integer i) {
            n = i;
        } else if (v instanceof Long l) {
            n = l;
        } else if (v instanceof BigInteger b && b.bitLength() < 63) {
            n = b.longValue();
        } else {
            erros.put(chave, MSG_NUMERO);
            return null;
        }
        if (n < 0 || n > MAXIMO) {
            erros.put(chave, MSG_NUMERO);
            return null;
        }
        return n;
    }

    @PutMapping(value = "/api/instagram/semanas/{inicio}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> informarSemana(
            @AuthenticationPrincipal UsuarioLogado u,
            @PathVariable String inicio,
            @RequestBody Map<String, Object> corpo) {
        Map<String, String> erros = Validacao.novo();
        LocalDate ini = null;
        try {
            ini = LocalDate.parse(inicio);
        } catch (DateTimeParseException e) {
            // erro abaixo
        }
        LocalDate atual = semanaAtual();
        if (ini == null || ini.isAfter(atual) || ini.isBefore(atual.minusWeeks(3)) || ini.getDayOfWeek() != DayOfWeek.MONDAY) {
            erros.put("inicio", "Escolha uma das últimas quatro semanas");
        }
        Long[] v = new Long[4];
        for (int i = 0; i < 4; i++) {
            v[i] = numero(corpo, CHAVES[i], erros);
        }
        if (erros.isEmpty() && v[0] == null && v[1] == null && v[2] == null && v[3] == null) {
            erros.put("visualizacoes", "Informe ao menos um número");
        }
        Validacao.falharSeHouver(erros);
        jdbc.update(
                """
                insert into instagram_semana (id, escritorio_id, inicio, visualizacoes, seguidores, interacoes,
                                              visitas_perfil, fonte, criado_em)
                values (?, ?, ?, ?, ?, ?, ?, 'MANUAL', ?)
                on conflict (escritorio_id, inicio, fonte) do update set visualizacoes = excluded.visualizacoes,
                    seguidores = excluded.seguidores, interacoes = excluded.interacoes,
                    visitas_perfil = excluded.visitas_perfil, fonte = 'MANUAL'
                """,
                UUID.randomUUID(),
                u.escritorioId(),
                ini,
                v[0],
                v[1],
                v[2],
                v[3],
                OffsetDateTime.now(clock));
        return LeituraInstagram.semanas(jdbc, u.escritorioId(), ini, ini, 1).get(0);
    }

    private static String texto(Object o, int max) {
        if (!(o instanceof String s)) {
            return null;
        }
        String t = s.trim();
        return t.isEmpty() || t.length() > max ? null : t;
    }

    @PostMapping(value = "/api/instagram/publicacoes", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> criarPublicacao(
            @AuthenticationPrincipal UsuarioLogado u, @RequestBody Map<String, Object> corpo) {
        Map<String, String> erros = Validacao.novo();
        String titulo = texto(corpo.get("titulo"), 120);
        if (titulo == null) {
            erros.put("titulo", "Informe o título (até 120 caracteres)");
        }
        String formato = corpo.get("formato") instanceof String f ? f : null;
        if (formato == null || !FORMATOS.contains(formato)) {
            erros.put("formato", "Escolha o formato");
        }
        LocalDate data = null;
        try {
            data = corpo.get("publicadaEm") instanceof String s ? LocalDate.parse(s.trim()) : null;
        } catch (DateTimeParseException e) {
            // erro abaixo
        }
        if (data == null) {
            erros.put("publicadaEm", "Informe uma data válida");
        } else if (data.isAfter(Hoje.de(clock))) {
            erros.put("publicadaEm", "A data não pode ser futura");
        }
        Long vis = numero(corpo, "visualizacoes", erros);
        if (vis == null && !erros.containsKey("visualizacoes")) {
            erros.put("visualizacoes", MSG_NUMERO);
        }
        Validacao.falharSeHouver(erros);
        UUID id = UUID.randomUUID();
        jdbc.update(
                """
                insert into instagram_publicacao (id, escritorio_id, titulo, formato, publicada_em, visualizacoes,
                                                  fonte, criado_em)
                values (?, ?, ?, ?, ?, ?, 'MANUAL', ?)
                """,
                id,
                u.escritorioId(),
                titulo,
                formato,
                data,
                vis,
                OffsetDateTime.now(clock));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", id);
        m.put("titulo", titulo);
        m.put("formato", formato);
        m.put("publicadaEm", data.toString());
        m.put("visualizacoes", vis);
        m.put("fonte", "MANUAL");
        m.put("apagavel", true);
        return ResponseEntity.status(HttpStatus.CREATED).body(m);
    }

    @DeleteMapping("/api/instagram/publicacoes/{id}")
    public ResponseEntity<Void> apagarPublicacao(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        UUID pid = uuidOu404(id, "publicacao_nao_encontrada");
        int n = jdbc.update(
                "delete from instagram_publicacao where id = ? and escritorio_id = ? and fonte <> 'API'",
                pid,
                u.escritorioId());
        if (n == 0) {
            boolean daMeta = jdbc.queryForObject(
                    "select exists (select 1 from instagram_publicacao where id = ? and escritorio_id = ?)",
                    Boolean.class,
                    pid,
                    u.escritorioId());
            if (daMeta) {
                throw new ApiException(HttpStatus.CONFLICT, "publicacao_da_meta");
            }
            throw new ApiException(HttpStatus.NOT_FOUND, "publicacao_nao_encontrada");
        }
        return ResponseEntity.noContent().build();
    }

    @PostMapping(value = "/api/instagram/roteiros", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> criarRoteiro(
            @AuthenticationPrincipal UsuarioLogado u, @RequestBody Map<String, Object> corpo) {
        Map<String, String> erros = Validacao.novo();
        String titulo = texto(corpo.get("titulo"), 120);
        if (titulo == null) {
            erros.put("titulo", "Informe o título (até 120 caracteres)");
        }
        String formato = texto(corpo.get("formato"), 60);
        if (formato == null) {
            erros.put("formato", "Informe o formato (até 60 caracteres)");
        }
        List<String[]> cenas = new ArrayList<>();
        if (!(corpo.get("cenas") instanceof List<?> lista) || lista.isEmpty() || lista.size() > 12) {
            erros.put("cenas", "Informe de 1 a 12 cenas");
        } else {
            for (int i = 0; i < lista.size(); i++) {
                Object c = lista.get(i);
                String quando = c instanceof Map<?, ?> mc ? texto(mc.get("quando"), 40) : null;
                String txt = c instanceof Map<?, ?> mc ? texto(mc.get("texto"), 300) : null;
                if (quando == null) {
                    erros.put("cenas." + i + ".quando", "Informe o tempo (até 40 caracteres)");
                }
                if (txt == null) {
                    erros.put("cenas." + i + ".texto", "Descreva a cena (até 300 caracteres)");
                }
                cenas.add(new String[] {quando, txt});
            }
        }
        Validacao.falharSeHouver(erros);
        UUID id = UUID.randomUUID();
        UUID esc = u.escritorioId();
        tx.executeWithoutResult(s -> {
            jdbc.update(
                    """
                    insert into instagram_roteiro (id, escritorio_id, titulo, formato, fonte, criado_em)
                    values (?, ?, ?, ?, 'MANUAL', ?)
                    """,
                    id,
                    esc,
                    titulo,
                    formato,
                    OffsetDateTime.now(clock));
            for (int i = 0; i < cenas.size(); i++) {
                jdbc.update(
                        "insert into instagram_cena (roteiro_id, ordem, quando, texto, fonte) values (?, ?, ?, ?, 'MANUAL')",
                        id,
                        i,
                        cenas.get(i)[0],
                        cenas.get(i)[1]);
            }
        });
        return ResponseEntity.status(HttpStatus.CREATED).body(roteiro(id, esc));
    }

    @DeleteMapping("/api/instagram/roteiros/{id}")
    public ResponseEntity<Void> apagarRoteiro(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        int n = jdbc.update(
                "delete from instagram_roteiro where id = ? and escritorio_id = ?",
                uuidOu404(id, "roteiro_nao_encontrado"),
                u.escritorioId());
        if (n == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, "roteiro_nao_encontrado");
        }
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/instagram/roteiros/{id}/tarefa")
    public ResponseEntity<Map<String, Object>> criarTarefa(
            @AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        UUID rid = uuidOu404(id, "roteiro_nao_encontrado");
        UUID esc = u.escritorioId();
        boolean[] criou = {false};
        UUID[] tarefaId = {null};
        LocalDate dia = proximaSexta();
        tx.executeWithoutResult(s -> {
            List<Map<String, Object>> r = jdbc.query(
                    "select titulo, tarefa_id from instagram_roteiro where id = ? and escritorio_id = ? for update",
                    (rs, n) -> {
                        Map<String, Object> m = new LinkedHashMap<>();
                        m.put("titulo", rs.getString("titulo"));
                        m.put("tarefa", rs.getObject("tarefa_id", UUID.class));
                        return m;
                    },
                    rid,
                    esc);
            if (r.isEmpty()) {
                throw new ApiException(HttpStatus.NOT_FOUND, "roteiro_nao_encontrado");
            }
            UUID existente = (UUID) r.get(0).get("tarefa");
            if (existente != null) {
                tarefaId[0] = existente;
                return;
            }
            UUID novo = UUID.randomUUID();
            jdbc.update(
                    "insert into tarefa (id, escritorio_id, projeto_id, titulo, dia, criado_em) values (?, ?, null, ?, ?, ?)",
                    novo,
                    esc,
                    "Gravar: " + r.get(0).get("titulo"),
                    dia,
                    OffsetDateTime.now(clock));
            jdbc.update(
                    "update instagram_roteiro set tarefa_id = ? where id = ? and escritorio_id = ?", novo, rid, esc);
            tarefaId[0] = novo;
            criou[0] = true;
        });
        Map<String, Object> tarefa = jdbc.queryForObject(
                "select id, titulo, dia from tarefa where id = ? and escritorio_id = ?",
                (rs, n) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", rs.getObject("id", UUID.class));
                    m.put("titulo", rs.getString("titulo"));
                    m.put("dia", rs.getObject("dia", LocalDate.class).toString());
                    return m;
                },
                tarefaId[0],
                esc);
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("roteiro", roteiro(rid, esc));
        corpo.put("tarefa", tarefa);
        return ResponseEntity.status(criou[0] ? HttpStatus.CREATED : HttpStatus.OK).body(corpo);
    }

    private LocalDate proximaSexta() {
        LocalDate hoje = Hoje.de(clock);
        int dias = (DayOfWeek.FRIDAY.getValue() - hoje.getDayOfWeek().getValue() + 7) % 7;
        return hoje.plusDays(dias == 0 ? 7 : dias);
    }
}
