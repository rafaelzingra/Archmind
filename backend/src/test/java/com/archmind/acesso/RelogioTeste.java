package com.archmind.acesso;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

public class RelogioTeste extends Clock {

    private volatile Instant agora = Instant.now();

    public void avancar(Duration d) {
        agora = agora.plus(d);
    }

    public void reiniciar() {
        agora = Instant.now();
    }

    /** Fixa o instante absoluto (volta ao normal em {@link #reiniciar()}). */
    public void fixar(Instant instante) {
        agora = instante;
    }

    @Override
    public ZoneId getZone() {
        return ZoneOffset.UTC;
    }

    @Override
    public Clock withZone(ZoneId zone) {
        RelogioTeste origem = this;
        return new Clock() {
            @Override
            public ZoneId getZone() {
                return zone;
            }

            @Override
            public Clock withZone(ZoneId outra) {
                return origem.withZone(outra);
            }

            @Override
            public Instant instant() {
                return origem.instant();
            }
        };
    }

    @Override
    public Instant instant() {
        return agora;
    }
}
