package com.archmind.cotacoes;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;

/** "Hoje" do escritório: fuso fixo, sem mexer no bean Clock (UTC). */
public final class Hoje {

    public static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    private Hoje() {}

    public static LocalDate de(Clock clock) {
        return LocalDate.now(clock.withZone(FUSO));
    }
}
