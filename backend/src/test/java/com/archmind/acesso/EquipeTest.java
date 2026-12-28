package com.archmind.acesso;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import java.time.Duration;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

class EquipeTest extends AcessoBase {

    private String criarConvite(Cookie titular, String email, String papel) throws Exception {
        MvcResult r = mvc.perform(postJson("/api/equipe/convites", Map.of("email", email, "papel", papel), titular))
                .andExpect(status().isCreated())
                .andReturn();
        return json.readTree(r.getResponse().getContentAsString()).get("token").asString();
    }

    private Map<String, String> aceite() {
        return Map.of("nome", "Bia", "senha", "senha-longa-456");
    }

    @Test
    void conviteViraContaComOPapelEOEmailDoConvite() throws Exception {
        Cookie titular = criarContaTitular("ana@studio.com");
        String token = criarConvite(titular, "Bia@Studio.com", "EQUIPE");

        mvc.perform(getCom("/api/convites/" + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("bia@studio.com"))
                .andExpect(jsonPath("$.papel").value("EQUIPE"))
                .andExpect(jsonPath("$.escritorio").value("Studio Teste"));

        MvcResult r = mvc.perform(postJson("/api/convites/" + token + "/aceite", aceite()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.papel").value("EQUIPE"))
                .andExpect(jsonPath("$.email").value("bia@studio.com"))
                .andExpect(jsonPath("$.escritorio").value("Studio Teste"))
                .andReturn();
        mvc.perform(getCom("/api/sessao", cookieDe(r))).andExpect(status().isOk());
    }

    @Test
    void servidorGuardaSoOResumoDoToken() throws Exception {
        Cookie titular = criarContaTitular("ana@studio.com");
        String token = criarConvite(titular, "bia@studio.com", "EQUIPE");
        String guardado = jdbc.queryForObject("select token_hash from convite", String.class);
        assertNotEquals(token, guardado);
        assertEquals(64, guardado.length());
        // a listagem nunca devolve o token
        mvc.perform(getCom("/api/equipe", titular))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.convites[0].token").doesNotExist())
                .andExpect(jsonPath("$.convites[0].email").value("bia@studio.com"));
    }

    @Test
    void conviteUsadoNaoServeDeNovoEOMesmoQueInexistente() throws Exception {
        Cookie titular = criarContaTitular("ana@studio.com");
        String token = criarConvite(titular, "bia@studio.com", "EQUIPE");
        mvc.perform(postJson("/api/convites/" + token + "/aceite", aceite())).andExpect(status().isCreated());

        String usado = mvc.perform(getCom("/api/convites/" + token))
                .andExpect(status().isNotFound())
                .andReturn()
                .getResponse()
                .getContentAsString();
        mvc.perform(postJson("/api/convites/" + token + "/aceite", aceite())).andExpect(status().isNotFound());
        String inexistente = mvc.perform(getCom("/api/convites/nao-existe"))
                .andExpect(status().isNotFound())
                .andReturn()
                .getResponse()
                .getContentAsString();
        assertEquals(inexistente, usado);
        assertEquals("{\"erro\":\"convite_invalido\"}", usado);
    }

    @Test
    void conviteVencidoFalha() throws Exception {
        Cookie titular = criarContaTitular("ana@studio.com");
        String token = criarConvite(titular, "bia@studio.com", "EQUIPE");
        relogio.avancar(Duration.ofDays(7).plusMinutes(1));
        mvc.perform(getCom("/api/convites/" + token)).andExpect(status().isNotFound());
        mvc.perform(postJson("/api/convites/" + token + "/aceite", aceite())).andExpect(status().isNotFound());
    }

    @Test
    void conviteRevogadoFalhaESaiDaLista() throws Exception {
        Cookie titular = criarContaTitular("ana@studio.com");
        String token = criarConvite(titular, "bia@studio.com", "EQUIPE");
        String id = jdbc.queryForObject("select id::text from convite", String.class);
        mvc.perform(deleteCom("/api/equipe/convites/" + id, titular)).andExpect(status().isNoContent());
        mvc.perform(getCom("/api/convites/" + token)).andExpect(status().isNotFound());
        mvc.perform(postJson("/api/convites/" + token + "/aceite", aceite())).andExpect(status().isNotFound());
        mvc.perform(getCom("/api/equipe", titular)).andExpect(jsonPath("$.convites.length()").value(0));
        mvc.perform(deleteCom("/api/equipe/convites/" + id, titular)).andExpect(status().isNotFound());
    }

    @Test
    void emailQueJaTemContaNaoPodeSerConvidado() throws Exception {
        Cookie titular = criarContaTitular("ana@studio.com");
        mvc.perform(postJson("/api/equipe/convites", Map.of("email", "ANA@studio.com", "papel", "EQUIPE"), titular))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("email_ja_tem_acesso"));
    }

    @Test
    void emailQueViraContaNoMeioTempoFazOAceiteFalhar() throws Exception {
        Cookie titular = criarContaTitular("ana@studio.com");
        String t1 = criarConvite(titular, "bia@studio.com", "EQUIPE");
        String t2 = criarConvite(titular, "bia@studio.com", "TITULAR");
        mvc.perform(postJson("/api/convites/" + t1 + "/aceite", aceite())).andExpect(status().isCreated());
        mvc.perform(postJson("/api/convites/" + t2 + "/aceite", aceite())).andExpect(status().isNotFound());
        assertEquals(2, jdbc.queryForObject("select count(*) from usuario", Integer.class));
        // o convite que falhou não fica marcado como usado
        assertEquals(1, jdbc.queryForObject("select count(*) from convite where usado_em is null", Integer.class));
    }

    @Test
    void papelInvalidoEEmailInvalidoDao400() throws Exception {
        Cookie titular = criarContaTitular("ana@studio.com");
        mvc.perform(postJson("/api/equipe/convites", Map.of("email", "bia@studio.com", "papel", "ADMIN"), titular))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.papel").exists());
        mvc.perform(postJson("/api/equipe/convites", Map.of("email", "bia", "papel", "EQUIPE"), titular))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.email").exists());
    }

    @Test
    void aceiteComSenhaCurtaDa400ENaoGastaOConvite() throws Exception {
        Cookie titular = criarContaTitular("ana@studio.com");
        String token = criarConvite(titular, "bia@studio.com", "EQUIPE");
        mvc.perform(postJson("/api/convites/" + token + "/aceite", Map.of("nome", "Bia", "senha", "curta")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.senha").exists());
        mvc.perform(getCom("/api/convites/" + token)).andExpect(status().isOk());
    }

    @Test
    void conviteDeOutroEscritorioNaoPodeSerRevogado() throws Exception {
        Cookie titular = criarContaTitular("ana@studio.com");
        criarConvite(titular, "bia@studio.com", "EQUIPE");
        String id = jdbc.queryForObject("select id::text from convite", String.class);
        // segundo escritório criado direto no banco (a API só permite um)
        jdbc.update("insert into escritorio (id, nome, criado_em) values (gen_random_uuid(), 'Outro', now())");
        jdbc.update(
                """
                insert into usuario (id, escritorio_id, nome, email, senha_hash, papel, criado_em)
                select gen_random_uuid(), id, 'Zé', 'ze@outro.com', 'x', 'TITULAR', now()
                from escritorio where nome = 'Outro'
                """);
        String zeId = jdbc.queryForObject("select id::text from usuario where email = 'ze@outro.com'", String.class);
        Cookie ze = cookieParaUsuario(zeId);
        mvc.perform(deleteCom("/api/equipe/convites/" + id, ze)).andExpect(status().isNotFound());
        mvc.perform(getCom("/api/equipe", ze))
                .andExpect(jsonPath("$.convites.length()").value(0))
                .andExpect(jsonPath("$.membros.length()").value(1));
    }

    @Test
    void equipeRecebe403EmTodaChamadaDoTitular() throws Exception {
        Cookie titular = criarContaTitular("ana@studio.com");
        Cookie membro = criarMembro(titular, "bia@studio.com", "EQUIPE");
        String token = criarConvite(titular, "caio@studio.com", "EQUIPE");
        String id = jdbc.queryForObject("select id::text from convite where email = 'caio@studio.com'", String.class);

        mvc.perform(getCom("/api/equipe", membro))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.erro").value("sem_permissao"));
        mvc.perform(postJson("/api/equipe/convites", Map.of("email", "x@y.com", "papel", "EQUIPE"), membro))
                .andExpect(status().isForbidden());
        mvc.perform(deleteCom("/api/equipe/convites/" + id, membro)).andExpect(status().isForbidden());
        // rota inexistente sob /api/equipe também é do titular
        mvc.perform(getCom("/api/equipe/qualquer", membro)).andExpect(status().isForbidden());
        // nada foi criado nem revogado
        mvc.perform(getCom("/api/convites/" + token)).andExpect(status().isOk());
    }

    @Test
    void papelVemDoBancoENaoDoToken() throws Exception {
        Cookie titular = criarContaTitular("ana@studio.com");
        Cookie membro = criarMembro(titular, "bia@studio.com", "EQUIPE");
        mvc.perform(getCom("/api/equipe", membro)).andExpect(status().isForbidden());

        jdbc.update("update usuario set papel = 'TITULAR' where email = 'bia@studio.com'");
        mvc.perform(getCom("/api/equipe", membro)).andExpect(status().isOk());
        mvc.perform(getCom("/api/sessao", membro)).andExpect(jsonPath("$.papel").value("TITULAR"));

        jdbc.update("update usuario set papel = 'EQUIPE' where email = 'bia@studio.com'");
        mvc.perform(getCom("/api/equipe", membro)).andExpect(status().isForbidden());
    }

    @Test
    void listaMembrosEConvitesPendentes() throws Exception {
        Cookie titular = criarContaTitular("ana@studio.com");
        criarMembro(titular, "bia@studio.com", "EQUIPE");
        criarConvite(titular, "caio@studio.com", "TITULAR");
        mvc.perform(getCom("/api/equipe", titular))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.membros.length()").value(2))
                .andExpect(jsonPath("$.membros[0].senhaHash").doesNotExist())
                .andExpect(jsonPath("$.convites.length()").value(1))
                .andExpect(jsonPath("$.convites[0].papel").value("TITULAR"))
                .andExpect(jsonPath("$.convites[0].expiraEm").exists());
    }
}
