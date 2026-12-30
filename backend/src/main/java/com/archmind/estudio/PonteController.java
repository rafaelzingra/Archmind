package com.archmind.estudio;

import com.archmind.acesso.ApiException;
import com.archmind.arquivos.Armazenamento;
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
                        where t.id = ? and v.trabalho_id is null order by a.id, v.numero desc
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
        return ResponseEntity.ok(t);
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
        JsonNode r = corpo.resultado();
        // O Postgres não guarda o caractere nulo em jsonb
        String texto = r == null || !r.isObject() ? "" : json.writeValueAsString(r).replace("\\u0000", "");
        if (texto.isEmpty() || texto.length() > RESULTADO_MAXIMO || !r.path("resumo").isString()) {
            throw ApiException.invalido(Map.of("resultado", "Resultado inválido"));
        }
        // O ligar.mjs só grava "caderno" depois de enviar o PDF
        boolean comCaderno = r.has("caderno") && !r.get("caderno").isNull();
        List<String> atuais = jdbc.query(
                "select coalesce(caderno_chave, '') from trabalho_agente where id = ? and vez = ?",
                (rs, n) -> rs.getString(1),
                id,
                corpo.vez());
        String chaveAtual = atuais.isEmpty() || atuais.get(0).isEmpty() ? null : atuais.get(0);
        if (comCaderno && !atuais.isEmpty() && chaveAtual == null) {
            throw new ApiException(
                    HttpStatus.UNPROCESSABLE_ENTITY, "invalido", Map.of("caderno", "O PDF do caderno não foi enviado"));
        }
        exigirVez(jdbc.update(
                """
                update trabalho_agente set estado = 'PRONTO', resultado = ?::jsonb, decisoes = '{}'::jsonb,
                       passo = null, erro = null, vez = null, visto_em = null%s
                where id = ? and vez = ? and estado in ('ANDANDO', 'DEVOLVIDO')
                """
                        .formatted(comCaderno ? "" : ", caderno_chave = null, caderno_tamanho = null"),
                texto,
                id,
                corpo.vez()));
        if (!comCaderno && chaveAtual != null) {
            armazenamento.apagar(chaveAtual);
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
                select escritorio_id::text, projeto_id::text, agente, caderno_chave from trabalho_agente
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
        jdbc.update("update trabalho_agente set caderno_chave = ?, caderno_tamanho = ? where id = ?", chave, pdf.length, id);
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
