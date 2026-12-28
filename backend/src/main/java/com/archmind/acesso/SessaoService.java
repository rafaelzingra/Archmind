package com.archmind.acesso;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.util.Date;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class SessaoService {

    public static final String COOKIE = "archmind_sessao";
    static final Duration VALIDADE = Duration.ofHours(8);

    private final SecretKey chave;
    private final boolean cookieSeguro;
    private final Clock clock;
    private final JdbcTemplate jdbc;

    public SessaoService(
            @Value("${archmind.jwt-secret}") String segredo,
            @Value("${archmind.cookie-secure}") boolean cookieSeguro,
            Clock clock,
            JdbcTemplate jdbc) {
        byte[] bytes = segredo.getBytes(StandardCharsets.UTF_8);
        if (segredo.length() < 32) {
            throw new IllegalStateException("JWT_SECRET precisa ter no mínimo 32 caracteres");
        }
        this.chave = Keys.hmacShaKeyFor(bytes);
        this.cookieSeguro = cookieSeguro;
        this.clock = clock;
        this.jdbc = jdbc;
    }

    public ResponseCookie criarCookie(UUID usuarioId) {
        Date agora = Date.from(clock.instant());
        String jwt = Jwts.builder()
                .subject(usuarioId.toString())
                .issuedAt(agora)
                .expiration(Date.from(clock.instant().plus(VALIDADE)))
                .signWith(chave, Jwts.SIG.HS256)
                .compact();
        return cookie(jwt, VALIDADE);
    }

    public ResponseCookie cookieApagado() {
        return cookie("", Duration.ZERO);
    }

    private ResponseCookie cookie(String valor, Duration idade) {
        return ResponseCookie.from(COOKIE, valor)
                .httpOnly(true)
                .secure(cookieSeguro)
                .sameSite("Strict")
                .path("/")
                .maxAge(idade)
                .build();
    }

    /** Lê o JWT e carrega usuário, papel e escritório do banco. Vazio se inválido ou usuário inexistente. */
    public Optional<UsuarioLogado> carregar(String jwt) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(chave)
                    .clock(() -> Date.from(clock.instant()))
                    .build()
                    .parseSignedClaims(jwt)
                    .getPayload();
            return buscar(UUID.fromString(claims.getSubject()));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }

    public Optional<UsuarioLogado> buscar(UUID id) {
        List<UsuarioLogado> lista = jdbc.query(
                """
                select u.id, u.escritorio_id, u.nome, u.email, u.papel, e.nome as escritorio
                from usuario u join escritorio e on e.id = u.escritorio_id
                where u.id = ?
                """,
                (rs, n) -> new UsuarioLogado(
                        rs.getObject("id", UUID.class),
                        rs.getObject("escritorio_id", UUID.class),
                        rs.getString("nome"),
                        rs.getString("email"),
                        rs.getString("papel"),
                        rs.getString("escritorio")),
                id);
        return lista.stream().findFirst();
    }
}
