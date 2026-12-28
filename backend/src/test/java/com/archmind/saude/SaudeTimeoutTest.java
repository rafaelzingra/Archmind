package com.archmind.saude;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.zaxxer.hikari.HikariDataSource;
import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;

class SaudeTimeoutTest {

    @Test
    void banco_fora_responde_503_em_poucos_segundos() {
        try (HikariDataSource ds = new HikariDataSource()) {
            ds.setJdbcUrl("jdbc:postgresql://localhost:1/inexistente");
            ds.setUsername("x");
            ds.setPassword("x");
            ds.setInitializationFailTimeout(-1);
            ds.setConnectionTimeout(2000);

            long inicio = System.nanoTime();
            ResponseEntity<?> r = new SaudeController(ds).saude();
            Duration gasto = Duration.ofNanos(System.nanoTime() - inicio);

            assertEquals(503, r.getStatusCode().value());
            assertTrue(gasto.toSeconds() < 6, "demorou " + gasto);
        }
    }
}
