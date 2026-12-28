package com.archmind.saude;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.zaxxer.hikari.HikariDataSource;
import java.time.Duration;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

// Usa a configuração real (application.properties): só o banco é trocado por uma porta fechada.
@SpringBootTest(
        properties = {
            "spring.datasource.url=jdbc:postgresql://localhost:1/inexistente",
            "spring.flyway.enabled=false",
            "spring.datasource.hikari.initialization-fail-timeout=-1"
        })
@AutoConfigureMockMvc
class SaudeTimeoutTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    DataSource dataSource;

    @Test
    void configuracaoRealTemTimeoutDe2s() {
        assertEquals(2000, ((HikariDataSource) dataSource).getConnectionTimeout());
    }

    @Test
    void bancoForaResponde503EmPoucosSegundos() throws Exception {
        long inicio = System.nanoTime();
        mvc.perform(get("/api/saude")).andExpect(status().isServiceUnavailable());
        Duration gasto = Duration.ofNanos(System.nanoTime() - inicio);
        assertTrue(gasto.toSeconds() < 6, "demorou " + gasto);
    }
}
