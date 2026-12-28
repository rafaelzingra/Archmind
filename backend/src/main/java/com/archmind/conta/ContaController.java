package com.archmind.conta;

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
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ContaController {

    public record NovaConta(String escritorio, String nome, String email, String senha) {}

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final PasswordEncoder encoder;
    private final SessaoService sessoes;
    private final Clock clock;

    public ContaController(
            JdbcTemplate jdbc, TransactionTemplate tx, PasswordEncoder encoder, SessaoService sessoes, Clock clock) {
        this.jdbc = jdbc;
        this.tx = tx;
        this.encoder = encoder;
        this.sessoes = sessoes;
        this.clock = clock;
    }

    @GetMapping("/api/entrada")
    public Map<String, Boolean> entrada() {
        return Map.of("precisaCriarConta", !temConta());
    }

    /** O titular criado com o login desligado não tem senha: ainda não é uma conta. */
    private boolean temConta() {
        Integer n = jdbc.queryForObject("select count(*) from usuario where senha_hash <> ''", Integer.class);
        return n != null && n > 0;
    }

    @PostMapping(value = "/api/conta", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> criar(@RequestBody NovaConta corpo) {
        String email = Validacao.normalizarEmail(corpo.email());
        Map<String, String> erros = Validacao.novo();
        Validacao.exigirNome(erros, "escritorio", corpo.escritorio());
        Validacao.exigirNome(erros, "nome", corpo.nome());
        Validacao.exigirEmail(erros, email);
        Validacao.exigirSenha(erros, corpo.senha());
        Validacao.falharSeHouver(erros);

        String hash = encoder.encode(corpo.senha());
        UUID escritorioId = UUID.randomUUID();
        OffsetDateTime agora = OffsetDateTime.now(clock);
        UUID usuarioId = tx.execute(status -> {
            jdbc.execute("lock table escritorio in exclusive mode");
            if (temConta()) {
                throw new ApiException(HttpStatus.CONFLICT, "conta_ja_existe");
            }
            List<UUID> semSenha = jdbc.query(
                    "select id from usuario where papel = 'TITULAR' order by criado_em, id limit 1",
                    (rs, n) -> rs.getObject("id", UUID.class));
            if (!semSenha.isEmpty()) {
                // Assume o titular do uso sem login, com tudo o que já foi cadastrado.
                UUID id = semSenha.get(0);
                jdbc.update(
                        "update escritorio set nome = ? where id = (select escritorio_id from usuario where id = ?)",
                        corpo.escritorio().trim(),
                        id);
                jdbc.update(
                        "update usuario set nome = ?, email = ?, senha_hash = ? where id = ?",
                        corpo.nome().trim(),
                        email,
                        hash,
                        id);
                return id;
            }
            UUID novoId = UUID.randomUUID();
            jdbc.update(
                    "insert into escritorio (id, nome, criado_em) values (?, ?, ?)",
                    escritorioId,
                    corpo.escritorio().trim(),
                    agora);
            jdbc.update(
                    "insert into usuario (id, escritorio_id, nome, email, senha_hash, papel, criado_em)"
                            + " values (?, ?, ?, ?, ?, 'TITULAR', ?)",
                    novoId,
                    escritorioId,
                    corpo.nome().trim(),
                    email,
                    hash,
                    agora);
            return novoId;
        });
        UsuarioLogado u = sessoes.buscar(usuarioId).orElseThrow();
        return ResponseEntity.status(HttpStatus.CREATED)
                .header(HttpHeaders.SET_COOKIE, sessoes.criarCookie(usuarioId).toString())
                .body(u.json());
    }
}
