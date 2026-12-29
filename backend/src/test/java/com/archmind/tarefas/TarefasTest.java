package com.archmind.tarefas;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.archmind.acesso.AcessoBase;
import jakarta.servlet.http.Cookie;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class TarefasTest extends AcessoBase {

    private MockHttpServletRequestBuilder patchJson(String url, Object corpo, Cookie... c) throws Exception {
        return patch(url).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(corpo))
                .cookie(c);
    }

    private String criar(Cookie c, Map<String, Object> corpo) throws Exception {
        MvcResult r = mvc.perform(postJson("/api/tarefas", corpo, c))
                .andExpect(status().isCreated())
                .andReturn();
        return json.readTree(r.getResponse().getContentAsString()).get("id").asString();
    }

    private String projeto(Cookie c, String nome) throws Exception {
        MvcResult r = mvc.perform(postJson(
                        "/api/projetos",
                        Map.of(
                                "nome", nome,
                                "prazo", "2027-03-10",
                                "areaM2", 100,
                                "cliente", Map.of("nome", "Maria")),
                        c))
                .andExpect(status().isCreated())
                .andReturn();
        return json.readTree(r.getResponse().getContentAsString()).get("id").asString();
    }

    private Cookie outroEscritorio() {
        jdbc.update("insert into escritorio (id, nome, criado_em) values (gen_random_uuid(), 'Outro', now())");
        jdbc.update(
                """
                insert into usuario (id, escritorio_id, nome, email, senha_hash, papel, criado_em)
                select gen_random_uuid(), id, 'Ze', 'ze@outro.com', 'x', 'TITULAR', now()
                from escritorio where nome = 'Outro'
                """);
        return cookieParaUsuario(
                jdbc.queryForObject("select id::text from usuario where email = 'ze@outro.com'", String.class));
    }

    @Test
    void criaListaNaOrdemEMostraProjeto() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(getCom("/api/tarefas", c)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        String p = projeto(c, "Casa A");
        criar(c, Map.of("titulo", "Sem dia"));
        criar(c, Map.of("titulo", "  Depois  ", "dia", "2027-01-10", "projetoId", p));
        criar(c, Map.of("titulo", "Antes", "dia", "2027-01-05"));
        mvc.perform(getCom("/api/tarefas", c))
                .andExpect(jsonPath("$[0].titulo").value("Antes"))
                .andExpect(jsonPath("$[0].projeto").doesNotExist())
                .andExpect(jsonPath("$[1].titulo").value("Depois"))
                .andExpect(jsonPath("$[1].projeto.nome").value("Casa A"))
                .andExpect(jsonPath("$[1].dia").value("2027-01-10"))
                .andExpect(jsonPath("$[1].concluida").value(false))
                .andExpect(jsonPath("$[2].titulo").value("Sem dia"))
                .andExpect(jsonPath("$[2].dia").doesNotExist());
    }

    @Test
    void concluiReabreMoveEExclui() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = criar(c, Map.of("titulo", "Tarefa"));
        mvc.perform(patchJson("/api/tarefas/" + id, Map.of("concluida", true), c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.concluida").value(true));
        String primeira = jdbc.queryForObject("select concluida_em::text from tarefa", String.class);
        relogio.avancar(java.time.Duration.ofHours(1));
        mvc.perform(patchJson("/api/tarefas/" + id, Map.of("concluida", true), c)).andExpect(status().isOk());
        org.junit.jupiter.api.Assertions.assertEquals(
                primeira, jdbc.queryForObject("select concluida_em::text from tarefa", String.class));
        mvc.perform(patchJson("/api/tarefas/" + id, Map.of("dia", "2027-02-01"), c))
                .andExpect(jsonPath("$.dia").value("2027-02-01"))
                .andExpect(jsonPath("$.concluida").value(true));
        Map<String, Object> tiraDia = new HashMap<>();
        tiraDia.put("dia", null);
        tiraDia.put("concluida", false);
        mvc.perform(patchJson("/api/tarefas/" + id, tiraDia, c))
                .andExpect(jsonPath("$.dia").doesNotExist())
                .andExpect(jsonPath("$.concluida").value(false));
        mvc.perform(patchJson("/api/tarefas/" + id, Map.of("concluida", false), c)).andExpect(status().isOk());
        mvc.perform(deleteCom("/api/tarefas/" + id, c)).andExpect(status().isNoContent());
        mvc.perform(deleteCom("/api/tarefas/" + id, c))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("tarefa_nao_encontrada"));
    }

    @Test
    void editaTitulo() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = criar(c, Map.of("titulo", "Antigo"));
        mvc.perform(patchJson("/api/tarefas/" + id, Map.of("titulo", "  Novo  "), c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titulo").value("Novo"));
        mvc.perform(patchJson("/api/tarefas/" + id, Map.of("titulo", "Outro", "dia", "2027-02-01"), c))
                .andExpect(jsonPath("$.titulo").value("Outro"))
                .andExpect(jsonPath("$.dia").value("2027-02-01"));
        mvc.perform(patchJson("/api/tarefas/" + id, Map.of("titulo", "  "), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.titulo").exists());
        mvc.perform(patchJson("/api/tarefas/" + id, Map.of("titulo", "a".repeat(201)), c))
                .andExpect(status().isBadRequest());
        mvc.perform(patchJson("/api/tarefas/" + id, Map.of(), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.corpo").value("Informe o título, o dia ou o estado da tarefa"));
        Cookie ze = outroEscritorio();
        mvc.perform(patchJson("/api/tarefas/" + id, Map.of("titulo", "Invasor"), ze))
                .andExpect(status().isNotFound());
        mvc.perform(patchJson("/api/tarefas/" + java.util.UUID.randomUUID(), Map.of("titulo", "x"), c))
                .andExpect(status().isNotFound());
        org.junit.jupiter.api.Assertions.assertEquals(
                "Outro", jdbc.queryForObject("select titulo from tarefa", String.class));
    }

    @Test
    void semSessaoDa401() throws Exception {
        mvc.perform(getCom("/api/tarefas")).andExpect(status().isUnauthorized());
        mvc.perform(postJson("/api/tarefas", Map.of("titulo", "x"))).andExpect(status().isUnauthorized());
        mvc.perform(deleteCom("/api/tarefas/" + java.util.UUID.randomUUID())).andExpect(status().isUnauthorized());
    }

    @Test
    void outroEscritorioNaoVeNemAlteraNemUsaProjeto() throws Exception {
        Cookie ana = criarContaTitular("ana@studio.com");
        String p = projeto(ana, "Casa A");
        String id = criar(ana, Map.of("titulo", "Minha"));
        Cookie ze = outroEscritorio();
        mvc.perform(getCom("/api/tarefas", ze)).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(patchJson("/api/tarefas/" + id, Map.of("concluida", true), ze))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("tarefa_nao_encontrada"));
        mvc.perform(deleteCom("/api/tarefas/" + id, ze)).andExpect(status().isNotFound());
        mvc.perform(postJson("/api/tarefas", Map.of("titulo", "x", "projetoId", p), ze))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("projeto_invalido"));
        mvc.perform(postJson(
                        "/api/tarefas", Map.of("titulo", "x", "projetoId", java.util.UUID.randomUUID().toString()), ana))
                .andExpect(status().isNotFound());
        mvc.perform(getCom("/api/tarefas", ana)).andExpect(jsonPath("$[0].concluida").value(false));
        org.junit.jupiter.api.Assertions.assertEquals(
                1, jdbc.queryForObject("select count(*) from tarefa", Integer.class));
    }

    @Test
    void validacoes() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(postJson("/api/tarefas", Map.of("titulo", "   "), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.titulo").exists());
        mvc.perform(postJson("/api/tarefas", Map.of("titulo", "a".repeat(201)), c))
                .andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/tarefas", Map.of("titulo", "a".repeat(200)), c))
                .andExpect(status().isCreated());
        mvc.perform(postJson("/api/tarefas", Map.of("titulo", "x", "dia", "ontem"), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.dia").exists());
        mvc.perform(postJson("/api/tarefas", Map.of("titulo", "x", "projetoId", "abc"), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.projetoId").exists());
        String id = criar(c, Map.of("titulo", "ok"));
        mvc.perform(patchJson("/api/tarefas/" + id, Map.of(), c)).andExpect(status().isBadRequest());
        mvc.perform(patchJson("/api/tarefas/" + id, Map.of("dia", "32/01"), c)).andExpect(status().isBadRequest());
        mvc.perform(patchJson("/api/tarefas/" + id, Map.of("concluida", "sim"), c))
                .andExpect(status().isBadRequest());
        mvc.perform(patchJson("/api/tarefas/nao-uuid", Map.of("concluida", true), c))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("tarefa_nao_encontrada"));
        mvc.perform(deleteCom("/api/tarefas/nao-uuid", c)).andExpect(status().isNotFound());
    }
}
