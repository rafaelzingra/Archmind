package com.archmind.acesso;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.archmind.BaseDeTesteComDocker;
import jakarta.servlet.http.Cookie;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest
@AutoConfigureMockMvc
@Import(AcessoBase.ConfigRelogio.class)
public abstract class AcessoBase extends BaseDeTesteComDocker {

    @TestConfiguration
    static class ConfigRelogio {
        @Bean
        @Primary
        RelogioTeste relogioTeste() {
            return new RelogioTeste();
        }

        @Bean
        @Primary
        com.archmind.arquivos.ArmazenamentoFalso armazenamentoFalso() {
            return new com.archmind.arquivos.ArmazenamentoFalso();
        }
    }

    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:16-alpine");

    static {
        BaseDeTesteComDocker.verificarDocker(org.testcontainers.DockerClientFactory.instance().isDockerAvailable());
        postgres.start();
    }

    @Autowired
    protected MockMvc mvc;

    @Autowired
    protected JdbcTemplate jdbc;

    @Autowired
    protected RelogioTeste relogio;

    protected final JsonMapper json = JsonMapper.builder().build();

    @BeforeEach
    void limpar() {
        jdbc.execute("truncate convite, usuario, escritorio, tentativa_login cascade");
        relogio.reiniciar();
    }

    protected MockHttpServletRequestBuilder postJson(String url, Object corpo, Cookie... cookies) throws Exception {
        var req = post(url).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(corpo));
        return cookies.length == 0 ? req : req.cookie(cookies);
    }

    protected MockHttpServletRequestBuilder getCom(String url, Cookie... cookies) {
        var req = get(url);
        return cookies.length == 0 ? req : req.cookie(cookies);
    }

    protected MockHttpServletRequestBuilder deleteCom(String url, Cookie... cookies) {
        var req = delete(url);
        return cookies.length == 0 ? req : req.cookie(cookies);
    }

    protected Cookie cookieDe(MvcResult r) {
        Cookie c = r.getResponse().getCookie(SessaoService.COOKIE);
        if (c == null) {
            throw new AssertionError("sem cookie de sessão");
        }
        return c;
    }

    @Autowired
    protected SessaoService sessoes;

    protected Cookie cookieParaUsuario(String id) {
        return new Cookie(
                SessaoService.COOKIE,
                sessoes.criarCookie(java.util.UUID.fromString(id)).getValue());
    }

    protected Cookie criarContaTitular(String email) throws Exception {
        MvcResult r = mvc.perform(postJson(
                        "/api/conta",
                        Map.of("escritorio", "Studio Teste", "nome", "Ana", "email", email, "senha", "senha-longa-123")))
                .andReturn();
        return cookieDe(r);
    }

    /** Titular cria o convite e a pessoa aceita; devolve o cookie da pessoa convidada. */
    protected Cookie criarMembro(Cookie titular, String email, String papel) throws Exception {
        MvcResult c = mvc.perform(postJson("/api/equipe/convites", Map.of("email", email, "papel", papel), titular))
                .andReturn();
        String token = json.readTree(c.getResponse().getContentAsString()).get("token").asString();
        MvcResult a = mvc.perform(postJson(
                        "/api/convites/" + token + "/aceite", Map.of("nome", "Bia", "senha", "senha-longa-456")))
                .andReturn();
        return cookieDe(a);
    }
}
