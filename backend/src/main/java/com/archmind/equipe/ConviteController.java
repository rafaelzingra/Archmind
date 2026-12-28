package com.archmind.equipe;

import com.archmind.acesso.ApiException;
import com.archmind.acesso.SessaoService;
import com.archmind.acesso.UsuarioLogado;
import com.archmind.acesso.Validacao;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ConviteController {

    public record Aceite(String nome, String senha) {}

    private record Convite(UUID id, UUID escritorioId, String email, String papel, String escritorio) {}

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final PasswordEncoder encoder;
    private final SessaoService sessoes;
    private final Clock clock;

    public ConviteController(
            JdbcTemplate jdbc, TransactionTemplate tx, PasswordEncoder encoder, SessaoService sessoes, Clock clock) {
        this.jdbc = jdbc;
        this.tx = tx;
        this.encoder = encoder;
        this.sessoes = sessoes;
        this.clock = clock;
    }

    private static ApiException invalido() {
        return new ApiException(HttpStatus.NOT_FOUND, "convite_invalido");
    }

    @GetMapping("/api/convites/{token}")
    public Map<String, Object> ver(@PathVariable String token) {
        List<Convite> lista = jdbc.query(
                """
                select c.id, c.escritorio_id, c.email, c.papel, e.nome as escritorio
                from convite c join escritorio e on e.id = c.escritorio_id
                where c.token_hash = ? and c.usado_em is null and c.revogado_em is null and c.expira_em > ?
                """,
                (rs, n) -> new Convite(
                        rs.getObject("id", UUID.class),
                        rs.getObject("escritorio_id", UUID.class),
                        rs.getString("email"),
                        rs.getString("papel"),
                        rs.getString("escritorio")),
                EquipeController.hashDoToken(token),
                OffsetDateTime.now(clock));
        Convite c = lista.stream().findFirst().orElseThrow(ConviteController::invalido);
        return Map.of("email", c.email(), "papel", c.papel(), "escritorio", c.escritorio());
    }

    @PostMapping(value = "/api/convites/{token}/aceite", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> aceitar(@PathVariable String token, @RequestBody Aceite corpo) {
        ver(token);
        Map<String, String> erros = Validacao.novo();
        Validacao.exigirNome(erros, "nome", corpo.nome());
        Validacao.exigirSenha(erros, corpo.senha());
        Validacao.falharSeHouver(erros);

        String hash = encoder.encode(corpo.senha());
        UUID usuarioId = UUID.randomUUID();
        OffsetDateTime agora = OffsetDateTime.now(clock);
        try {
        tx.executeWithoutResult(status -> {
            List<Convite> usados = jdbc.query(
                    """
                    update convite set usado_em = ?
                    where token_hash = ? and usado_em is null and revogado_em is null and expira_em > ?
                    returning id, escritorio_id, email, papel, '' as escritorio
                    """,
                    (rs, n) -> new Convite(
                            rs.getObject("id", UUID.class),
                            rs.getObject("escritorio_id", UUID.class),
                            rs.getString("email"),
                            rs.getString("papel"),
                            rs.getString("escritorio")),
                    agora,
                    EquipeController.hashDoToken(token),
                    agora);
            if (usados.size() != 1) {
                throw invalido();
            }
            Convite c = usados.get(0);
            Integer existe = jdbc.queryForObject(
                    "select count(*) from usuario where lower(email) = ?", Integer.class, c.email());
            if (existe != null && existe > 0) {
                throw invalido();
            }
            jdbc.update(
                    "insert into usuario (id, escritorio_id, nome, email, senha_hash, papel, criado_em)"
                            + " values (?, ?, ?, ?, ?, ?, ?)",
                    usuarioId,
                    c.escritorioId(),
                    corpo.nome().trim(),
                    c.email(),
                    hash,
                    c.papel(),
                    agora);
        });
        } catch (org.springframework.dao.DuplicateKeyException e) {
            throw invalido();
        }
        UsuarioLogado u = sessoes.buscar(usuarioId).orElseThrow();
        return ResponseEntity.status(HttpStatus.CREATED)
                .header(HttpHeaders.SET_COOKIE, sessoes.criarCookie(usuarioId).toString())
                .body(u.json());
    }
}
