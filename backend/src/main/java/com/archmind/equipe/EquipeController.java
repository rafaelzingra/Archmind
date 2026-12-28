package com.archmind.equipe;

import com.archmind.acesso.ApiException;
import com.archmind.acesso.UsuarioLogado;
import com.archmind.acesso.Validacao;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class EquipeController {

    public record NovoConvite(String email, String papel) {}

    private static final SecureRandom ALEATORIO = new SecureRandom();

    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final int conviteDias;

    public EquipeController(JdbcTemplate jdbc, Clock clock, @Value("${archmind.convite-dias:7}") int conviteDias) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.conviteDias = conviteDias;
    }

    static String resumo(String token) {
        try {
            byte[] h = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(h);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    public static String hashDoToken(String token) {
        return resumo(token);
    }

    @GetMapping("/api/equipe")
    public Map<String, Object> listar(@AuthenticationPrincipal UsuarioLogado u) {
        List<Map<String, Object>> membros = jdbc.query(
                "select id, nome, email, papel from usuario where escritorio_id = ? order by criado_em, nome",
                (rs, n) -> Map.<String, Object>of(
                        "id", rs.getObject("id", UUID.class),
                        "nome", rs.getString("nome"),
                        "email", rs.getString("email"),
                        "papel", rs.getString("papel")),
                u.escritorioId());
        List<Map<String, Object>> convites = jdbc.query(
                """
                select id, email, papel, expira_em from convite
                where escritorio_id = ? and usado_em is null and revogado_em is null and expira_em > ?
                order by criado_em
                """,
                (rs, n) -> Map.<String, Object>of(
                        "id", rs.getObject("id", UUID.class),
                        "email", rs.getString("email"),
                        "papel", rs.getString("papel"),
                        "expiraEm", rs.getObject("expira_em", OffsetDateTime.class).toString()),
                u.escritorioId(),
                OffsetDateTime.now(clock));
        return Map.of("membros", membros, "convites", convites);
    }

    @PostMapping(value = "/api/equipe/convites", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> convidar(
            @AuthenticationPrincipal UsuarioLogado u, @RequestBody NovoConvite corpo) {
        String email = Validacao.normalizarEmail(corpo.email());
        Map<String, String> erros = new HashMap<>();
        Validacao.exigirEmail(erros, email);
        if (!"TITULAR".equals(corpo.papel()) && !"EQUIPE".equals(corpo.papel())) {
            erros.put("papel", "Escolha titular ou equipe");
        }
        Validacao.falharSeHouver(erros);

        Integer existe =
                jdbc.queryForObject("select count(*) from usuario where lower(email) = ?", Integer.class, email);
        if (existe != null && existe > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "email_ja_tem_acesso");
        }

        byte[] bytes = new byte[32];
        ALEATORIO.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        UUID id = UUID.randomUUID();
        OffsetDateTime agora = OffsetDateTime.now(clock);
        OffsetDateTime expira = agora.plusDays(conviteDias);
        jdbc.update(
                "insert into convite (id, escritorio_id, email, papel, token_hash, expira_em, criado_por, criado_em)"
                        + " values (?, ?, ?, ?, ?, ?, ?, ?)",
                id,
                u.escritorioId(),
                email,
                corpo.papel(),
                resumo(token),
                expira,
                u.id(),
                agora);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of(
                        "id", id, "email", email, "papel", corpo.papel(), "expiraEm", expira.toString(), "token", token));
    }

    @DeleteMapping("/api/equipe/convites/{id}")
    public ResponseEntity<Void> revogar(@AuthenticationPrincipal UsuarioLogado u, @PathVariable UUID id) {
        int n = jdbc.update(
                "update convite set revogado_em = ? where id = ? and escritorio_id = ?"
                        + " and usado_em is null and revogado_em is null",
                OffsetDateTime.now(clock),
                id,
                u.escritorioId());
        if (n == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, "convite_invalido");
        }
        return ResponseEntity.noContent().build();
    }
}
