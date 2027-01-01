package com.archmind.arquivos;

import java.io.InputStream;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.UUID;
import java.util.function.Supplier;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

/** Guarda um arquivo no projeto. Nome que já existe vira versão nova. */
@Component
public class GuardaArquivos {

    private static final int TENTATIVAS = 3;

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final Clock clock;
    private final Armazenamento armazenamento;

    public GuardaArquivos(
            JdbcTemplate jdbc, PlatformTransactionManager transacoes, Clock clock, Armazenamento armazenamento) {
        this.jdbc = jdbc;
        this.tx = new TransactionTemplate(transacoes);
        // Também é chamado logo depois de outra transação terminar, quando a dela já não grava nada
        this.tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.clock = clock;
        this.armazenamento = armazenamento;
    }

    /** O trabalho só vem quando o arquivo é a entrega aprovada de um agente. */
    public UUID guardar(
            UUID escritorio,
            UUID usuario,
            UUID projeto,
            String nome,
            Supplier<InputStream> conteudo,
            long tamanho,
            UUID trabalho) {
        String extensao = TiposDeArquivo.extensao(nome);
        UUID versao = UUID.randomUUID();
        String chave = escritorio + "/" + projeto + "/" + versao;
        armazenamento.gravar(
                chave,
                conteudo,
                tamanho,
                TiposDeArquivo.contentType(extensao),
                TiposDeArquivo.contentDisposition(extensao, nome));
        for (int tentativa = 1; ; tentativa++) {
            try {
                return tx.execute(status -> {
                    OffsetDateTime agora = OffsetDateTime.now(clock);
                    jdbc.update(
                            "insert into arquivo (id, escritorio_id, projeto_id, nome, criado_em)"
                                    + " values (?, ?, ?, ?, ?) on conflict do nothing",
                            UUID.randomUUID(),
                            escritorio,
                            projeto,
                            nome,
                            agora);
                    UUID arquivo = jdbc.queryForObject(
                            "select id from arquivo where projeto_id = ? and escritorio_id = ?"
                                    + " and lower(nome) = lower(?)",
                            UUID.class,
                            projeto,
                            escritorio,
                            nome);
                    jdbc.update(
                            """
                            insert into arquivo_versao (id, arquivo_id, numero, nome_original, extensao, tamanho,
                                                        chave, enviado_por, criado_em, trabalho_id, entrega_agente)
                            select ?, ?, coalesce(max(numero), 0) + 1, ?, ?, ?, ?, ?, ?, ?,
                                   (select agente from trabalho_agente where id = ?)
                            from arquivo_versao where arquivo_id = ?
                            """,
                            versao,
                            arquivo,
                            nome,
                            extensao,
                            tamanho,
                            chave,
                            usuario,
                            agora,
                            trabalho,
                            trabalho,
                            arquivo);
                    return arquivo;
                });
            } catch (DuplicateKeyException e) {
                if (tentativa >= TENTATIVAS) {
                    throw e;
                }
            }
        }
    }
}
