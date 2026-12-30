package com.archmind.instagram;

import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Atualiza as contas conectadas a cada 6 horas e uma vez ao subir (R3). */
@Component
public class AtualizacaoAgendada {

    static final Duration INTERVALO = Duration.ofHours(6);
    private static final Logger LOG = LoggerFactory.getLogger(AtualizacaoAgendada.class);

    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final SincronizaInstagram sincroniza;
    private final boolean ativo;

    public AtualizacaoAgendada(
            JdbcTemplate jdbc,
            Clock clock,
            SincronizaInstagram sincroniza,
            @Value("${archmind.instagram.agendador:true}") boolean ativo) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.sincroniza = sincroniza;
        this.ativo = ativo;
    }

    @Scheduled(initialDelayString = "PT15S", fixedDelayString = "PT6H")
    void agendado() {
        if (ativo) {
            rodar();
        }
    }

    /** Cada conexão com a última atualização de mais de 6 horas; o erro de um escritório não para os outros. */
    public void rodar() {
        List<UUID> escritorios = jdbc.query(
                """
                select escritorio_id from instagram_conexao
                where situacao = 'CONECTADA' and (atualizada_em is null or atualizada_em < ?)
                order by escritorio_id
                """,
                (rs, n) -> rs.getObject(1, UUID.class),
                OffsetDateTime.now(clock).minus(INTERVALO));
        for (UUID esc : escritorios) {
            try {
                sincroniza.sincronizar(esc);
            } catch (RuntimeException e) {
                LOG.warn("Atualização do Instagram não concluída ({})", e.getClass().getSimpleName());
            }
        }
    }
}
