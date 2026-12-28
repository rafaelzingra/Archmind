package com.archmind.acesso;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.support.TransactionTemplate;

@TestPropertySource(properties = "archmind.login-ligado=false")
class SemLoginTest extends AcessoBase {

    @Autowired
    TransactionTemplate tx;

    @Autowired
    PasswordEncoder encoder;

    private int usuarios() {
        return jdbc.queryForObject("select count(*) from usuario", Integer.class);
    }

    @Test
    void bancoVazioAbreComoTitularSemConta() throws Exception {
        mvc.perform(getCom("/api/sessao"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.papel").value("TITULAR"))
                .andExpect(jsonPath("$.semLogin").value(true));
        mvc.perform(getCom("/api/contas")).andExpect(status().isOk());
        mvc.perform(getCom("/api/cotacoes")).andExpect(status().isOk());
        assertEquals(1, usuarios());
    }

    @Test
    void chamadasAoMesmoTempoCriamUmTitularSo() throws Exception {
        Callable<Integer> chamada =
                () -> mvc.perform(getCom("/api/projetos")).andReturn().getResponse().getStatus();
        try (var pool = Executors.newFixedThreadPool(6)) {
            for (var r : pool.invokeAll(List.of(chamada, chamada, chamada, chamada, chamada, chamada))) {
                assertEquals(200, r.get());
            }
        }
        assertEquals(1, usuarios());
    }

    @Test
    void usaOEscritorioQueJaExistia() throws Exception {
        jdbc.update("insert into escritorio values ('00000000-0000-0000-0000-000000000001', 'Studio', now())");
        jdbc.update("insert into usuario values ('00000000-0000-0000-0000-000000000002',"
                + " '00000000-0000-0000-0000-000000000001', 'Ana', 'ana@studio.com', 'x', 'TITULAR', now())");
        mvc.perform(getCom("/api/sessao")).andExpect(jsonPath("$.escritorio").value("Studio"));
        assertEquals(1, usuarios());
    }

    @Test
    void contaConviteEEquipeFicamFechados() throws Exception {
        mvc.perform(getCom("/api/entrada")).andExpect(status().isForbidden());
        mvc.perform(getCom("/api/equipe")).andExpect(status().isForbidden());
        mvc.perform(getCom("/api/convites/abc")).andExpect(status().isForbidden());
        mvc.perform(postJson("/api/sessao", Map.of("email", "a@b.com", "senha", "x")))
                .andExpect(status().isForbidden());
        mvc.perform(postJson("/api/conta", Map.of("nome", "x"))).andExpect(status().isForbidden());
        mvc.perform(getCom("/api/saude")).andExpect(status().isOk());
    }

    @Test
    void outroSiteOuOutroEnderecoNaoEntram() throws Exception {
        mvc.perform(getCom("/api/projetos").header("Sec-Fetch-Site", "cross-site"))
                .andExpect(status().isUnauthorized());
        mvc.perform(getCom("/api/projetos").header("Sec-Fetch-Site", "same-site"))
                .andExpect(status().isUnauthorized());
        mvc.perform(getCom("/api/projetos").with(r -> {
                    r.setServerName("outro-site.com");
                    return r;
                }))
                .andExpect(status().isUnauthorized());
        mvc.perform(getCom("/api/projetos").header("Sec-Fetch-Site", "same-origin"))
                .andExpect(status().isOk());
        assertEquals(1, usuarios());
    }

    @Test
    void religarOLoginAssumeOMesmoEscritorio() throws Exception {
        mvc.perform(getCom("/api/sessao")).andExpect(status().isOk());
        String id = jdbc.queryForObject("select id::text from usuario", String.class);

        var conta = new com.archmind.conta.ContaController(jdbc, tx, encoder, sessoes, relogio);
        assertTrue(conta.entrada().get("precisaCriarConta"));
        conta.criar(new com.archmind.conta.ContaController.NovaConta(
                "Studio Ana", "Ana", "ana@studio.com", "senha-longa-123"));

        assertEquals(id, jdbc.queryForObject("select id::text from usuario", String.class));
        assertEquals("Studio Ana", jdbc.queryForObject("select nome from escritorio", String.class));
        assertEquals(false, conta.entrada().get("precisaCriarConta"));
    }
}
