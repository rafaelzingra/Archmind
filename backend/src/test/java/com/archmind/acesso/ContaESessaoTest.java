package com.archmind.acesso;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import java.time.Duration;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

class ContaESessaoTest extends AcessoBase {

    static final Map<String, String> CONTA =
            Map.of("escritorio", "Studio", "nome", "Ana", "email", "Ana@Studio.com", "senha", "senha-longa-123");

    @Test
    void entradaDizSePrecisaCriarConta() throws Exception {
        mvc.perform(getCom("/api/entrada")).andExpect(jsonPath("$.precisaCriarConta").value(true));
        mvc.perform(postJson("/api/conta", CONTA)).andExpect(status().isCreated());
        mvc.perform(getCom("/api/entrada")).andExpect(jsonPath("$.precisaCriarConta").value(false));
    }

    @Test
    void criaContaUmaVezSoComCookieSeguroESenhaComHash() throws Exception {
        MvcResult r = mvc.perform(postJson("/api/conta", CONTA))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.papel").value("TITULAR"))
                .andExpect(jsonPath("$.email").value("ana@studio.com"))
                .andExpect(jsonPath("$.escritorio").value("Studio"))
                .andExpect(jsonPath("$.senha").doesNotExist())
                .andExpect(jsonPath("$.senhaHash").doesNotExist())
                .andReturn();
        String setCookie = r.getResponse().getHeader("Set-Cookie");
        assertTrue(setCookie.contains("HttpOnly"));
        assertTrue(setCookie.contains("SameSite=Strict"));
        String hash = jdbc.queryForObject("select senha_hash from usuario", String.class);
        assertNotEquals("senha-longa-123", hash);
        assertTrue(hash.startsWith("$2"));

        mvc.perform(postJson("/api/conta", Map.of("escritorio", "Outro", "nome", "Zé", "email", "ze@x.com", "senha", "outra-senha-123")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("conta_ja_existe"));
        assertEquals(1, jdbc.queryForObject("select count(*) from escritorio", Integer.class));
    }

    @Test
    void cadastroInvalidoDevolveErroPorCampo() throws Exception {
        mvc.perform(postJson("/api/conta", Map.of("escritorio", "", "nome", "Ana", "email", "ruim", "senha", "curta")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erro").value("invalido"))
                .andExpect(jsonPath("$.campos.escritorio").exists())
                .andExpect(jsonPath("$.campos.email").exists())
                .andExpect(jsonPath("$.campos.senha").exists());
        assertEquals(0, jdbc.queryForObject("select count(*) from escritorio", Integer.class));
    }

    @Test
    void senhaMultibyteAcimaDe72BytesDevolve400() throws Exception {
        String longa = "é".repeat(40); // 40 caracteres, 80 bytes
        mvc.perform(postJson("/api/conta", Map.of("escritorio", "Studio", "nome", "Ana", "email", "a@x.com", "senha", longa)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.senha").exists());
        mvc.perform(postJson("/api/conta", Map.of("escritorio", "Studio", "nome", "Ana", "email", "a@x.com", "senha", "é".repeat(36))))
                .andExpect(status().isCreated());
    }

    @Test
    void entraComSenhaCertaEmailSemDiferenciarMaiusculas() throws Exception {
        criarContaTitular("ana@studio.com");
        MvcResult r = mvc.perform(postJson("/api/sessao", Map.of("email", "ANA@studio.com", "senha", "senha-longa-123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.papel").value("TITULAR"))
                .andReturn();
        mvc.perform(getCom("/api/sessao", cookieDe(r)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Ana"));
    }

    @Test
    void senhaErradaEEmailInexistenteDaoARespostaIgual() throws Exception {
        criarContaTitular("ana@studio.com");
        String a = mvc.perform(postJson("/api/sessao", Map.of("email", "ana@studio.com", "senha", "errada-errada")))
                .andExpect(status().isUnauthorized())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String b = mvc.perform(postJson("/api/sessao", Map.of("email", "ninguem@x.com", "senha", "errada-errada")))
                .andExpect(status().isUnauthorized())
                .andReturn()
                .getResponse()
                .getContentAsString();
        assertEquals(a, b);
        assertEquals("{\"erro\":\"credenciais_invalidas\"}", a);
    }

    @Test
    void bloqueiaNaQuintaFalhaEDesbloqueiaDepoisDe15Minutos() throws Exception {
        criarContaTitular("ana@studio.com");
        Map<String, String> errada = Map.of("email", "ana@studio.com", "senha", "errada-errada");
        for (int i = 0; i < 5; i++) {
            mvc.perform(postJson("/api/sessao", errada)).andExpect(status().isUnauthorized());
        }
        mvc.perform(postJson("/api/sessao", errada))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.erro").value("muitas_tentativas"));
        // senha certa também fica bloqueada
        mvc.perform(postJson("/api/sessao", Map.of("email", "ana@studio.com", "senha", "senha-longa-123")))
                .andExpect(status().isTooManyRequests());

        relogio.avancar(Duration.ofMinutes(16));
        mvc.perform(postJson("/api/sessao", Map.of("email", "ana@studio.com", "senha", "senha-longa-123")))
                .andExpect(status().isOk());
    }

    @Test
    void bloqueioParaEmailSemContaTemARespostaIgual() throws Exception {
        criarContaTitular("ana@studio.com");
        Map<String, String> sem = Map.of("email", "fantasma@x.com", "senha", "errada-errada");
        for (int i = 0; i < 5; i++) {
            mvc.perform(postJson("/api/sessao", sem)).andExpect(status().isUnauthorized());
        }
        String corpoSem = mvc.perform(postJson("/api/sessao", sem))
                .andExpect(status().isTooManyRequests())
                .andReturn()
                .getResponse()
                .getContentAsString();

        Map<String, String> com = Map.of("email", "ana@studio.com", "senha", "errada-errada");
        for (int i = 0; i < 5; i++) {
            mvc.perform(postJson("/api/sessao", com)).andExpect(status().isUnauthorized());
        }
        String corpoCom = mvc.perform(postJson("/api/sessao", com))
                .andExpect(status().isTooManyRequests())
                .andReturn()
                .getResponse()
                .getContentAsString();
        assertEquals(corpoSem, corpoCom);
    }

    @Test
    void sucessoZeraAContagemDeFalhas() throws Exception {
        criarContaTitular("ana@studio.com");
        Map<String, String> errada = Map.of("email", "ana@studio.com", "senha", "errada-errada");
        for (int i = 0; i < 4; i++) {
            mvc.perform(postJson("/api/sessao", errada)).andExpect(status().isUnauthorized());
        }
        mvc.perform(postJson("/api/sessao", Map.of("email", "ana@studio.com", "senha", "senha-longa-123")))
                .andExpect(status().isOk());
        for (int i = 0; i < 4; i++) {
            mvc.perform(postJson("/api/sessao", errada)).andExpect(status().isUnauthorized());
        }
    }

    @Test
    void rotasProtegidasSemSessaoDao401() throws Exception {
        mvc.perform(getCom("/api/sessao")).andExpect(status().isUnauthorized());
        mvc.perform(getCom("/api/equipe")).andExpect(status().isUnauthorized());
        mvc.perform(getCom("/api/qualquer-coisa")).andExpect(status().isUnauthorized());
        mvc.perform(deleteCom("/api/sessao")).andExpect(status().isUnauthorized());
        mvc.perform(getCom("/api/saude")).andExpect(status().isOk());
        mvc.perform(getCom("/api/entrada")).andExpect(status().isOk());
    }

    @Test
    void cookieAdulteradoOuDeUsuarioInexistenteDa401() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(getCom("/api/sessao", new Cookie(SessaoService.COOKIE, c.getValue() + "x")))
                .andExpect(status().isUnauthorized());
        jdbc.execute("truncate convite, usuario, escritorio, tentativa_login cascade");
        mvc.perform(getCom("/api/sessao", c)).andExpect(status().isUnauthorized());
    }

    @Test
    void sessaoVenceEm8Horas() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(getCom("/api/sessao", c)).andExpect(status().isOk());
        relogio.avancar(Duration.ofHours(8).plusMinutes(1));
        mvc.perform(getCom("/api/sessao", c)).andExpect(status().isUnauthorized());
    }

    @Test
    void sairApagaOCookie() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        MvcResult r = mvc.perform(deleteCom("/api/sessao", c)).andExpect(status().isNoContent()).andReturn();
        assertTrue(r.getResponse().getHeader("Set-Cookie").contains("Max-Age=0"));
    }

    @Test
    void escritaSoAceitaJson() throws Exception {
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/sessao")
                        .contentType("text/plain")
                        .content("x"))
                .andExpect(status().isUnsupportedMediaType());
    }
}
