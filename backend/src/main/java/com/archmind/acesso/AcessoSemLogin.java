package com.archmind.acesso;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Uso local, com o login desligado (LOGIN_LIGADO=false): toda chamada feita neste computador entra como o titular do
 * escritório. Num banco vazio, o titular nasce sem senha, e a tela de criar conta o assume se o login for religado.
 */
@Component
public class AcessoSemLogin {

    private static final Set<String> ESTE_COMPUTADOR = Set.of("localhost", "127.0.0.1", "[::1]", "::1");
    private static final Set<String> ORIGENS = Set.of("same-origin", "none");

    private final boolean loginLigado;
    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final SessaoService sessoes;
    private final Clock clock;

    public AcessoSemLogin(
            @Value("${archmind.login-ligado}") boolean loginLigado,
            JdbcTemplate jdbc,
            TransactionTemplate tx,
            SessaoService sessoes,
            Clock clock) {
        this.loginLigado = loginLigado;
        this.jdbc = jdbc;
        this.tx = tx;
        this.sessoes = sessoes;
        this.clock = clock;
    }

    public boolean ativo() {
        return !loginLigado;
    }

    /** Sem cookie de sessão, é isto que impede outro site aberto no navegador de usar o sistema. */
    boolean veioDesteComputador(HttpServletRequest req) {
        String origem = req.getHeader("Sec-Fetch-Site");
        return ESTE_COMPUTADOR.contains(req.getServerName()) && (origem == null || ORIGENS.contains(origem));
    }

    UsuarioLogado titular() {
        UUID id = buscarTitular();
        return sessoes.buscar(id == null ? criarTitular() : id).orElseThrow();
    }

    private UUID buscarTitular() {
        List<UUID> ids = jdbc.query(
                "select id from usuario where papel = 'TITULAR' order by criado_em, id limit 1",
                (rs, n) -> rs.getObject("id", UUID.class));
        return ids.isEmpty() ? null : ids.get(0);
    }

    private UUID criarTitular() {
        return tx.execute(status -> {
            // A tela faz várias chamadas ao mesmo tempo: só a primeira cria.
            jdbc.execute("lock table escritorio in exclusive mode");
            UUID existente = buscarTitular();
            if (existente != null) {
                return existente;
            }
            UUID escritorio = UUID.randomUUID();
            UUID usuario = UUID.randomUUID();
            OffsetDateTime agora = OffsetDateTime.now(clock);
            jdbc.update("insert into escritorio (id, nome, criado_em) values (?, 'Escritório', ?)", escritorio, agora);
            jdbc.update(
                    "insert into usuario (id, escritorio_id, nome, email, senha_hash, papel, criado_em)"
                            + " values (?, ?, 'Arquiteta', 'arquiteta@localhost', '', 'TITULAR', ?)",
                    usuario,
                    escritorio,
                    agora);
            return usuario;
        });
    }
}
