package com.archmind.estudio;

import com.archmind.acesso.ApiException;
import com.archmind.arquivos.Armazenamento;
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
                       p.nome, p.etapa, p.area_m2, p.prazo
                from trabalho_agente t join projeto p on p.id = t.projeto_id where t.id = ?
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
        exigirVez(jdbc.update(
                """
                update trabalho_agente set estado = 'PRONTO', resultado = ?::jsonb, decisoes = '{}'::jsonb,
                       passo = null, erro = null, vez = null, visto_em = null
                where id = ? and vez = ? and estado in ('ANDANDO', 'DEVOLVIDO')
                """,
                texto,
                id,
                corpo.vez()));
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
