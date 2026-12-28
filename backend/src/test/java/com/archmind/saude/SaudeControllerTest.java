package com.archmind.saude;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.archmind.BaseDeTesteComDocker;
import java.sql.SQLException;
import java.util.List;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.testcontainers.postgresql.PostgreSQLContainer;

@SpringBootTest
@AutoConfigureMockMvc
class SaudeControllerTest extends BaseDeTesteComDocker {

    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:16-alpine");

    static {
        BaseDeTesteComDocker.verificarDocker(org.testcontainers.DockerClientFactory.instance().isDockerAvailable());
        postgres.start();
    }

    @Autowired
    MockMvc mvc;

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void respondeOkComBancoOk() throws Exception {
        mvc.perform(get("/api/saude"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"))
                .andExpect(jsonPath("$.banco").value("ok"));
    }

    @Test
    void flywayCriouVersaoBaseComUmaLinha() {
        List<Integer> versoes = jdbc.queryForList("select versao from versao_base", Integer.class);
        assertEquals(List.of(1), versoes);
    }

    @Test
    void responde503QuandoBancoFalha() throws Exception {
        DataSource falho = new org.springframework.jdbc.datasource.AbstractDataSource() {
            @Override
            public java.sql.Connection getConnection() throws SQLException {
                throw new SQLException("banco fora");
            }

            @Override
            public java.sql.Connection getConnection(String u, String p) throws SQLException {
                throw new SQLException("banco fora");
            }
        };
        MockMvc falhoMvc = MockMvcBuilders.standaloneSetup(new SaudeController(falho)).build();
        falhoMvc.perform(get("/api/saude"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value("erro"))
                .andExpect(jsonPath("$.banco").value("indisponivel"));
    }
}
