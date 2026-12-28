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

    @Override
    public ZoneId getZone() {
        return ZoneOffset.UTC;
    }

    @Override
    public Clock withZone(ZoneId zone) {
        return this;
    }

    @Override
    public Instant instant() {
        return agora;
    }
}
