package com.archmind.estudio;

import com.archmind.acesso.ApiException;
import com.archmind.arquivos.Armazenamento;
import com.archmind.instagram.RoteirosDoAgente;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

/**
 * Lado do computador: o programa estudio/ligar.mjs busca o próximo pedido, chama o Claude e devolve a entrega.
 * Não usa a sessão da tela, e sim um segredo próprio. Sem ESTUDIO_TOKEN configurado, tudo aqui é recusado.
 */
@RestController
public class PonteController {

    public record Passo(UUID vez, String passo) {}

    public record Resultado(UUID vez, JsonNode resultado) {}

    public record Falha(UUID vez, String erro) {}

    /** Sem sinal por este tempo, o trabalho volta para a fila. */
    static final Duration ABANDONADO = Duration.ofMinutes(2);

    /** Cabe a entrega com as fotos do 3D. */
    static final int RESULTADO_MAXIMO = 8_000_000;

    static final long CADERNO_MAXIMO = 30L * 1024 * 1024;

    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final Armazenamento armazenamento;
    private final JsonMapper json;
    private final byte[] token;

    public PonteController(
            JdbcTemplate jdbc,
            Clock clock,
            Armazenamento armazenamento,
            JsonMapper json,
            @Value("${archmind.estudio-token:}") String token) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.armazenamento = armazenamento;
        this.json = json;
        this.token = token.getBytes(StandardCharsets.UTF_8);
    }

    private void conferir(String enviado) {
        if (token.length == 0
                || enviado == null
                || !MessageDigest.isEqual(token, enviado.getBytes(StandardCharsets.UTF_8))) {
            throw new ApiException(HttpStatus.FORBIDDEN, "token_invalido");
        }
        jdbc.update(
                "insert into estudio_sinal (id, visto_em) values (1, ?)"
                        + " on conflict (id) do update set visto_em = excluded.visto_em",
                OffsetDateTime.now(clock));
    }

    private void exigirVez(int alterados) {
        if (alterados == 0) {
            throw new ApiException(HttpStatus.CONFLICT, "trabalho_de_outro");
        }
    }

    @Transactional
    @PostMapping("/api/ponte/proximo")
    public ResponseEntity<Map<String, Object>> proximo(
            @RequestHeader(name = "X-Estudio-Token", required = false) String enviado) {
        conferir(enviado);
        OffsetDateTime agora = OffsetDateTime.now(clock);
        List<UUID> achado = jdbc.query(
                """
                select id from trabalho_agente
                where estado in ('ANDANDO', 'DEVOLVIDO') and (vez is null or visto_em < ?)
                order by criado_em, id limit 1 for update skip locked
                """,
                (rs, n) -> rs.getObject(1, UUID.class),
                agora.minus(ABANDONADO));
        if (achado.isEmpty()) {
            return ResponseEntity.noContent().build();
        }
        UUID id = achado.get(0);
        UUID vez = UUID.randomUUID();
        jdbc.update("update trabalho_agente set vez = ?, visto_em = ? where id = ?", vez, agora, id);
        Map<String, Object> t = jdbc.queryForObject(
                """
                select t.agente, t.pedido, t.instrucoes, t.rodada, t.comentario, t.fase_pedida, t.resultado::text as resultado,
                       t.projeto_id, p.nome, p.etapa, p.area_m2, p.prazo
                from trabalho_agente t left join projeto p on p.id = t.projeto_id where t.id = ?
                """,
                (rs, n) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", id);
                    m.put("vez", vez);
                    m.put("agente", rs.getString("agente"));
                    m.put("agenteNome", Agente.de(rs.getString("agente")).nome());
                    String instrucoes = rs.getString("instrucoes");
                    String pedido = rs.getString("pedido");
                    m.put("pedido", instrucoes == null ? pedido : pedido + "\n\n" + instrucoes);
                    m.put("rodada", rs.getInt("rodada"));
                    m.put("comentario", rs.getString("comentario"));
                    m.put("fasePedida", rs.getString("fase_pedida"));
                    String anterior = rs.getString("resultado");
                    m.put("anterior", anterior == null ? null : json.readTree(anterior));
                    if (rs.getObject("projeto_id") == null) {
                        m.put("projeto", null);
                        return m;
                    }
                    Map<String, Object> proj = new LinkedHashMap<>();
                    proj.put("nome", rs.getString("nome"));
                    proj.put("etapa", rs.getString("etapa"));
                    proj.put("areaM2", rs.getBigDecimal("area_m2"));
                    LocalDate prazo = rs.getObject("prazo", LocalDate.class);
                    proj.put("prazo", prazo == null ? null : prazo.toString());
                    m.put("projeto", proj);
                    return m;
                },
                id);
        t.put(
                "arquivos",
                jdbc.query(
                        """
                        select distinct on (a.id) a.id, a.nome, v.numero, v.tamanho
                        from trabalho_agente t
                        join arquivo a on a.projeto_id = t.projeto_id and a.escritorio_id = t.escritorio_id
                        join arquivo_versao v on v.arquivo_id = a.id
                        -- O PDF de uma entrega repete o que já vai em "entregas"
                        where t.id = ? and v.entrega_agente is null order by a.id, v.numero desc
                        """,
                        (rs, n) -> Map.<String, Object>of(
                                "id", rs.getObject("id", UUID.class),
                                "nome", rs.getString("nome"),
                                "numero", rs.getInt("numero"),
                                "tamanho", rs.getLong("tamanho")),
                        id));
        // Todo agente recebe o que os outros já entregaram no projeto, em qualquer etapa
        t.put(
                "entregas",
                jdbc.query(
                        """
                        select o.agente, o.pedido, o.estado, o.rodada, o.comentario, o.criado_em,
                               o.resultado::text as resultado, o.decisoes::text as decisoes, o.escolha
                        from trabalho_agente t
                        join trabalho_agente o on o.projeto_id = t.projeto_id and o.escritorio_id = t.escritorio_id
                        where t.id = ? and o.id <> t.id and o.resultado is not null
                        order by o.criado_em, o.id
                        """,
                        (rs, n) -> {
                            Map<String, Object> m = new LinkedHashMap<>();
                            m.put("agente", rs.getString("agente"));
                            m.put("agenteNome", Agente.de(rs.getString("agente")).nome());
                            m.put("pedido", rs.getString("pedido"));
                            m.put("estado", rs.getString("estado"));
                            m.put("rodada", rs.getInt("rodada"));
                            m.put("comentario", rs.getString("comentario"));
                            m.put("criadoEm", rs.getObject("criado_em", OffsetDateTime.class).toString());
                            m.put("resultado", json.readTree(rs.getString("resultado")));
                            m.put("decisoes", json.readTree(rs.getString("decisoes")));
                            m.put("escolha", rs.getString("escolha"));
                            return m;
                        },
                        id));
        if (t.get("projeto") == null) {
            Map<String, Object> escritorio = escritorio(id);
            t.put("escritorio", escritorio);
        }
        return ResponseEntity.ok(t);
    }

    private static final int PROJETOS_NA_LEITURA = 10;
    private static final int ENTREGAS_POR_PROJETO = 5;

    /** Nomes de projeto e de cliente do escritório do trabalho: o que nunca pode sair numa ideia. */
    private List<String> proibidos(UUID trabalho) {
        return jdbc.query(
                """
                select distinct nome from (
                    select p.nome from projeto p join trabalho_agente t on t.escritorio_id = p.escritorio_id
                    where t.id = ?
                    union all
                    select c.nome from cliente c join trabalho_agente t on t.escritorio_id = c.escritorio_id
                    where t.id = ?) n
                where nome <> ''
                """,
                (rs, n) -> rs.getString(1),
                trabalho,
                trabalho);
    }

    private static String redigir(String texto, List<String> proibidos) {
        if (texto == null) {
            return null;
        }
        String r = texto;
        for (String p : proibidos.stream()
                .sorted((a, b) -> Integer.compare(b.length(), a.length()))
                .toList()) {
            r = java.util.regex.Pattern.compile(
                            "(?<![\\p{L}\\p{N}])" + java.util.regex.Pattern.quote(p.trim()) + "(?![\\p{L}\\p{N}])",
                            java.util.regex.Pattern.CASE_INSENSITIVE | java.util.regex.Pattern.UNICODE_CASE)
                    .matcher(r)
                    .replaceAll("[omitido]");
        }
        return r;
    }

    /** O que o agente de Instagram lê: projetos sem nome, os números que ela informou e os roteiros que já tem. */
    private Map<String, Object> escritorio(UUID trabalho) {
        UUID esc = jdbc.queryForObject("select escritorio_id from trabalho_agente where id = ?", UUID.class, trabalho);
        List<String> proibidos = proibidos(trabalho);
        List<Map<String, Object>> projetos = new java.util.ArrayList<>();
        jdbc.query(
                """
                select id, etapa, area_m2 from projeto where escritorio_id = ?
                order by criado_em desc, id limit ?
                """,
                (java.sql.ResultSet rs) -> {
                    Map<String, Object> p = new LinkedHashMap<>();
                    p.put("rotulo", "Projeto " + (char) ('A' + projetos.size()));
                    p.put("etapa", rs.getString("etapa"));
                    p.put("areaM2", rs.getBigDecimal("area_m2"));
                    p.put(
                            "entregas",
                            jdbc.query(
                                    """
                                    select agente, resultado->>'resumo' as resumo, resultado->>'observacao' as observacao
                                    from trabalho_agente
                                    where projeto_id = ? and estado = 'APROVADO' and resultado is not null
                                    order by criado_em desc, id limit ?
                                    """,
                                    (r, n) -> {
                                        Map<String, Object> e = new LinkedHashMap<>();
                                        e.put("agente", Agente.de(r.getString("agente")).nome());
                                        e.put("resumo", redigir(r.getString("resumo"), proibidos));
                                        e.put("observacao", redigir(r.getString("observacao"), proibidos));
                                        return e;
                                    },
                                    rs.getObject("id", UUID.class),
                                    ENTREGAS_POR_PROJETO));
                    projetos.add(p);
                },
                esc,
                PROJETOS_NA_LEITURA);
        Map<String, Object> instagram = new LinkedHashMap<>();
        instagram.put(
                "semanas",
                jdbc.query(
                        """
                        select inicio, visualizacoes, seguidores, interacoes, visitas_perfil, fonte
                        from instagram_semana where escritorio_id = ? order by inicio desc limit 8
                        """,
                        (rs, n) -> {
                            Map<String, Object> m = new LinkedHashMap<>();
                            LocalDate ini = rs.getObject("inicio", LocalDate.class);
                            m.put("inicio", ini.toString());
                            m.put("fim", ini.plusDays(6).toString());
                            for (String[] c : new String[][] {
                                {"visualizacoes", "visualizacoes"},
                                {"seguidores", "seguidores"},
                                {"interacoes", "interacoes"},
                                {"visitasPerfil", "visitas_perfil"}
                            }) {
                                long v = rs.getLong(c[1]);
                                m.put(c[0], rs.wasNull() ? null : v);
                            }
                            m.put("fonte", rs.getString("fonte"));
                            return m;
                        },
                        esc));
        instagram.put(
                "publicacoes",
                jdbc.query(
                        """
                        select titulo, formato, publicada_em, visualizacoes, fonte from instagram_publicacao
                        where escritorio_id = ? order by visualizacoes desc, publicada_em desc, id limit 10
                        """,
                        (rs, n) -> {
                            Map<String, Object> m = new LinkedHashMap<>();
                            m.put("titulo", rs.getString("titulo"));
                            m.put("formato", rs.getString("formato"));
                            m.put("publicadaEm", rs.getObject("publicada_em", LocalDate.class).toString());
                            m.put("visualizacoes", rs.getLong("visualizacoes"));
                            m.put("fonte", rs.getString("fonte"));
                            return m;
                        },
                        esc));
        instagram.put(
                "roteiros",
                jdbc.query(
                        """
                        select titulo, formato from instagram_roteiro where escritorio_id = ?
                        order by criado_em desc, id limit 50
                        """,
                        (rs, n) -> Map.<String, Object>of("titulo", rs.getString(1), "formato", rs.getString(2)),
                        esc));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("projetos", projetos);
        m.put("instagram", instagram);
        m.put("proibidos", proibidos);
        return m;
    }

    /**
     * O agente de Instagram entrega três roteiros que o servidor confere de novo (limites e nomes proibidos);
     * nos outros agentes o campo "roteiros" não existe e é descartado.
     */
    private JsonNode conferirRoteiros(UUID id, UUID vez, JsonNode r) {
        List<String> agente =
                jdbc.query("select agente from trabalho_agente where id = ? and vez = ?", (rs, n) -> rs.getString(1), id, vez);
        if (agente.isEmpty() || r == null || !r.isObject()) {
            return r;
        }
        if (!Agente.INSTAGRAM.id().equals(agente.get(0))) {
            if (!r.has("roteiros")) {
                return r;
            }
            ObjectNode copia = ((ObjectNode) r).deepCopy();
            copia.remove("roteiros");
            return copia;
        }
        Map<String, String> erros = RoteirosDoAgente.conferir(r, proibidos(id));
        if (erros.isEmpty()
                && !r.path("observacao").isString()
                && !jdbc.queryForObject(
                        """
                        select exists (select 1 from instagram_semana s join trabalho_agente t on t.escritorio_id = s.escritorio_id where t.id = ?)
                            or exists (select 1 from instagram_publicacao s join trabalho_agente t on t.escritorio_id = s.escritorio_id where t.id = ?)
                        """,
                        Boolean.class,
                        id,
                        id)) {
            erros = Map.of("observacao", "Diga na observação que não há números");
        }
        if (!erros.isEmpty()) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "invalido", erros);
        }
        return r;
    }

    @GetMapping("/api/ponte/trabalhos/{id}/arquivos/{arquivoId}/{numero}")
    public ResponseEntity<InputStreamResource> arquivo(
            @RequestHeader(name = "X-Estudio-Token", required = false) String enviado,
            @PathVariable UUID id,
            @PathVariable UUID arquivoId,
            @PathVariable int numero) {
        conferir(enviado);
        return EstudioController.conteudo(jdbc, armazenamento, id, arquivoId, numero);
    }

    @PostMapping("/api/ponte/trabalhos/{id}/passo")
    public ResponseEntity<Void> passo(
            @RequestHeader(name = "X-Estudio-Token", required = false) String enviado,
            @PathVariable UUID id,
            @RequestBody Passo corpo) {
        conferir(enviado);
        String passo = corpo.passo() == null ? "" : corpo.passo();
        exigirVez(jdbc.update(
                """
                update trabalho_agente set passo = ?, visto_em = ?
                where id = ? and vez = ? and estado in ('ANDANDO', 'DEVOLVIDO')
                """,
                passo.substring(0, Math.min(passo.length(), 200)),
                OffsetDateTime.now(clock),
                id,
                corpo.vez()));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/ponte/trabalhos/{id}/resultado")
    public ResponseEntity<Void> resultado(
            @RequestHeader(name = "X-Estudio-Token", required = false) String enviado,
            @PathVariable UUID id,
            @RequestBody Resultado corpo) {
        conferir(enviado);
        // O formato detalhado é conferido em estudio/trabalho.mjs, que pede a correção ao próprio agente
        JsonNode r = conferirRoteiros(id, corpo.vez(), corpo.resultado());
        // O Postgres não guarda o caractere nulo em jsonb
        String texto = r == null || !r.isObject() ? "" : json.writeValueAsString(r).replace("\\u0000", "");
        if (texto.isEmpty() || texto.length() > RESULTADO_MAXIMO || !r.path("resumo").isString()) {
            throw ApiException.invalido(Map.of("resultado", "Resultado inválido"));
        }
        // O ligar.mjs só grava "caderno" depois de enviar o PDF
        boolean comCaderno = r.has("caderno") && !r.get("caderno").isNull();
        List<String[]> atuais = jdbc.query(
                "select coalesce(caderno_chave, ''), coalesce(caderno_pendente_chave, '') from trabalho_agente"
                        + " where id = ? and vez = ?",
                (rs, n) -> new String[] {rs.getString(1), rs.getString(2)},
                id,
                corpo.vez());
        String chaveAtual = atuais.isEmpty() || atuais.get(0)[0].isEmpty() ? null : atuais.get(0)[0];
        String pendente = atuais.isEmpty() || atuais.get(0)[1].isEmpty() ? null : atuais.get(0)[1];
        if (comCaderno && !atuais.isEmpty() && pendente == null) {
            throw new ApiException(
                    HttpStatus.UNPROCESSABLE_ENTITY, "invalido", Map.of("caderno", "O PDF do caderno não foi enviado"));
        }
        exigirVez(jdbc.update(
                """
                update trabalho_agente set estado = 'PRONTO', resultado = ?::jsonb, decisoes = '{}'::jsonb,
                       passo = null, erro = null, vez = null, visto_em = null%s
                where id = ? and vez = ? and estado in ('ANDANDO', 'DEVOLVIDO')
                """
                        .formatted(
                        comCaderno
                                ? ", caderno_chave = caderno_pendente_chave, caderno_tamanho = caderno_pendente_tamanho,"
                                        + " caderno_pendente_chave = null, caderno_pendente_tamanho = null"
                                : ", caderno_chave = null, caderno_tamanho = null,"
                                        + " caderno_pendente_chave = null, caderno_pendente_tamanho = null"),
                texto,
                id,
                corpo.vez()));
        // O caderno da rodada anterior só sai quando o desta rodada (ou a falta dele) é entregue
        if (chaveAtual != null) {
            armazenamento.apagar(chaveAtual);
        }
        if (!comCaderno && pendente != null) {
            armazenamento.apagar(pendente);
        }
        return ResponseEntity.noContent().build();
    }

    /** PDF do caderno executivo, guardado como rascunho do trabalho até ele ser aprovado. */
    @PostMapping(value = "/api/ponte/trabalhos/{id}/caderno", consumes = "application/pdf")
    public ResponseEntity<Void> caderno(
            @RequestHeader(name = "X-Estudio-Token", required = false) String enviado,
            @PathVariable UUID id,
            @RequestParam UUID vez,
            HttpServletRequest pedido)
            throws IOException {
        conferir(enviado);
        List<String[]> t = jdbc.query(
                """
                select escritorio_id::text, projeto_id::text, agente, caderno_pendente_chave from trabalho_agente
                where id = ? and vez = ? and estado in ('ANDANDO', 'DEVOLVIDO')
                """,
                (rs, n) -> new String[] {rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4)},
                id,
                vez);
        if (t.isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "trabalho_de_outro");
        }
        if (!Agente.PROJETO_EXECUTIVO.id().equals(t.get(0)[2])) {
            throw ApiException.invalido(Map.of("caderno", "Só o projeto executivo entrega caderno"));
        }
        if (pedido.getContentLengthLong() > CADERNO_MAXIMO) {
            throw ApiException.invalido(Map.of("caderno", "O caderno passa de 30 MB"));
        }
        byte[] pdf = pedido.getInputStream().readNBytes((int) CADERNO_MAXIMO + 1);
        if (pdf.length > CADERNO_MAXIMO) {
            throw ApiException.invalido(Map.of("caderno", "O caderno passa de 30 MB"));
        }
        if (pdf.length < 5 || !new String(pdf, 0, 5, StandardCharsets.ISO_8859_1).equals("%PDF-")) {
            throw ApiException.invalido(Map.of("caderno", "O arquivo não é um PDF"));
        }
        String chave = t.get(0)[0] + "/" + t.get(0)[1] + "/caderno-" + id + "-" + UUID.randomUUID();
        armazenamento.gravar(chave, () -> new java.io.ByteArrayInputStream(pdf), pdf.length, "application/pdf", "inline");
        // Condicionado à vez e ao estado: PDF que chega depois de parar ou excluir não fica órfão
        int gravado = jdbc.update(
                """
                update trabalho_agente set caderno_pendente_chave = ?, caderno_pendente_tamanho = ?
                where id = ? and vez = ? and estado in ('ANDANDO', 'DEVOLVIDO')
                """,
                chave,
                pdf.length,
                id,
                vez);
        if (gravado == 0) {
            armazenamento.apagar(chave);
            throw new ApiException(HttpStatus.CONFLICT, "trabalho_de_outro");
        }
        if (t.get(0)[3] != null) {
            armazenamento.apagar(t.get(0)[3]);
        }
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/ponte/trabalhos/{id}/falha")
    public ResponseEntity<Void> falha(
            @RequestHeader(name = "X-Estudio-Token", required = false) String enviado,
            @PathVariable UUID id,
            @RequestBody Falha corpo) {
        conferir(enviado);
        String erro = corpo.erro() == null ? "" : corpo.erro().replace("\u0000", "");
        exigirVez(jdbc.update(
                """
                update trabalho_agente set estado = 'FALHOU', erro = ?, passo = null, vez = null, visto_em = null
                where id = ? and vez = ? and estado in ('ANDANDO', 'DEVOLVIDO')
                """,
                erro.substring(0, Math.min(erro.length(), 500)),
                id,
                corpo.vez()));
        return ResponseEntity.noContent().build();
    }
}
