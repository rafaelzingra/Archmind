package com.archmind.acesso;

import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SessaoController {

    public record Credenciais(String email, String senha) {}

    static final int MAX_FALHAS = 5;
    static final Duration BLOQUEIO = Duration.ofMinutes(15);

    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;
    private final SessaoService sessoes;
    private final Clock clock;
    private final String hashFalso;
    private final AcessoSemLogin semLogin;

    public SessaoController(
            JdbcTemplate jdbc,
            PasswordEncoder encoder,
            SessaoService sessoes,
            Clock clock,
            AcessoSemLogin semLogin) {
        this.semLogin = semLogin;
        this.jdbc = jdbc;
        this.encoder = encoder;
        this.sessoes = sessoes;
        this.clock = clock;
        this.hashFalso = encoder.encode(UUID.randomUUID().toString());
    }

    @PostMapping(value = "/api/sessao", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> entrar(@RequestBody Credenciais corpo) {
        String email = Validacao.normalizarEmail(corpo.email());
        String senha = corpo.senha() == null ? "" : corpo.senha();
        OffsetDateTime agora = OffsetDateTime.now(clock);

        List<OffsetDateTime> bloqueios = jdbc.query(
                "select bloqueado_ate from tentativa_login where email_normalizado = ?",
                (rs, n) -> rs.getObject("bloqueado_ate", OffsetDateTime.class),
                email);
        if (!bloqueios.isEmpty() && bloqueios.get(0) != null) {
            if (bloqueios.get(0).isAfter(agora)) {
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "muitas_tentativas");
            }
            jdbc.update("delete from tentativa_login where email_normalizado = ?", email);
        }

        List<UUID> ids = jdbc.query(
                "select id from usuario where lower(email) = ?", (rs, n) -> rs.getObject("id", UUID.class), email);
        boolean ok;
        if (ids.isEmpty()) {
            encoder.matches(senha, hashFalso);
            ok = false;
        } else {
            String hash = jdbc.queryForObject("select senha_hash from usuario where id = ?", String.class, ids.get(0));
            ok = encoder.matches(senha, hash);
        }

        if (!ok) {
            Integer falhas = jdbc.queryForObject(
                    "insert into tentativa_login (email_normalizado, falhas) values (?, 1)"
                            + " on conflict (email_normalizado) do update"
                            + " set falhas = tentativa_login.falhas + 1 returning falhas",
                    Integer.class,
                    email);
            if (falhas != null && falhas >= MAX_FALHAS) {
                jdbc.update(
                        "update tentativa_login set bloqueado_ate = ? where email_normalizado = ?",
                        agora.plus(BLOQUEIO),
                        email);
            }
            throw new ApiException(HttpStatus.UNAUTHORIZED, "credenciais_invalidas");
        }

        jdbc.update("delete from tentativa_login where email_normalizado = ?", email);
        UsuarioLogado u = sessoes.buscar(ids.get(0)).orElseThrow();
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, sessoes.criarCookie(u.id()).toString())
                .body(u.json());
    }

    @GetMapping("/api/sessao")
    public Map<String, Object> atual(@AuthenticationPrincipal UsuarioLogado usuario) {
        Map<String, Object> r = new LinkedHashMap<>(usuario.json());
        r.put("semLogin", semLogin.ativo());
        return r;
    }

    @DeleteMapping("/api/sessao")
    public ResponseEntity<Void> sair() {
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, sessoes.cookieApagado().toString())
                .build();
    }
}
