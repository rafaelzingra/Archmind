package com.archmind.projetos;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.archmind.acesso.AcessoBase;
import jakarta.servlet.http.Cookie;
import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class CadastrosTest extends AcessoBase {

    private String criar(Cookie c, String nome, Object cliente) throws Exception {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("nome", nome);
        m.put("prazo", "2027-03-10");
        m.put("areaM2", 120.5);
        if (cliente instanceof String id) {
            m.put("clienteId", id);
        } else {
            m.put("cliente", cliente);
        }
        MvcResult r = mvc.perform(postJson("/api/projetos", m, c)).andExpect(status().isCreated()).andReturn();
        return json.readTree(r.getResponse().getContentAsString()).get("id").asString();
    }

    private String clienteDe(Cookie c, String projeto) throws Exception {
        MvcResult r = mvc.perform(getCom("/api/projetos/" + projeto, c)).andReturn();
        return json.readTree(r.getResponse().getContentAsString()).get("cliente").get("id").asString();
    }

    private MockHttpServletRequestBuilder putJson(String url, Object corpo, Cookie c) throws Exception {
        return put(url).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(corpo)).cookie(c);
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
    void editaClienteComValidacaoEEscritorio() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String cli = clienteDe(c, criar(c, "Casa", Map.of("nome", "Maria", "email", "m@x.com", "telefone", "1")));
        mvc.perform(putJson("/api/clientes/" + cli, Map.of("nome", " Maria S. ", "email", "", "telefone", "99"), c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Maria S."))
                .andExpect(jsonPath("$.email").doesNotExist())
                .andExpect(jsonPath("$.telefone").value("99"))
                .andExpect(jsonPath("$.projetosAtivos").value(1));
        mvc.perform(putJson("/api/clientes/" + cli, Map.of("telefone", "55"), c))
                .andExpect(jsonPath("$.nome").value("Maria S."));
        mvc.perform(putJson("/api/clientes/" + cli, Map.of("nome", " ", "email", "x", "telefone", "1".repeat(31)), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.nome").exists())
                .andExpect(jsonPath("$.campos.email").exists())
                .andExpect(jsonPath("$.campos.telefone").exists());
        mvc.perform(putJson("/api/clientes/" + cli, Map.of("nome", "X"), outroEscritorio()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("cliente_nao_encontrado"));
        mvc.perform(putJson("/api/clientes/nao-e-uuid", Map.of("nome", "X"), c)).andExpect(status().isNotFound());
    }

    @Test
    void arquivaClienteSoSemProjetoAtivoERestaura() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = criar(c, "Casa", Map.of("nome", "Maria"));
        String cli = clienteDe(c, p);
        mvc.perform(postJson("/api/clientes/" + cli + "/arquivar", Map.of(), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("cliente_com_projeto_ativo"))
                .andExpect(jsonPath("$.projetos[0].nome").value("Casa"))
                .andExpect(jsonPath("$.projetos[0].id").value(p));
        mvc.perform(postJson("/api/clientes/" + cli + "/arquivar", Map.of(), outroEscritorio()))
                .andExpect(status().isNotFound());
        jdbc.update("update projeto set arquivado_em = now()");
        mvc.perform(postJson("/api/clientes/" + cli + "/arquivar", Map.of(), c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.arquivadoEm").isNotEmpty());
        mvc.perform(getCom("/api/clientes", c)).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(getCom("/api/clientes?arquivados=true", c))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].projetosAtivos").value(0));
        mvc.perform(putJson("/api/clientes/" + cli, Map.of("nome", "Z"), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("cliente_arquivado"));
        Map<String, Object> novo = new LinkedHashMap<>();
        novo.put("nome", "Outra");
        novo.put("prazo", "2027-03-10");
        novo.put("areaM2", 10);
        novo.put("clienteId", cli);
        mvc.perform(postJson("/api/projetos", novo, c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("cliente_arquivado"));
        mvc.perform(postJson("/api/clientes/" + cli + "/restaurar", Map.of(), c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.arquivadoEm").doesNotExist());
        mvc.perform(getCom("/api/clientes", c)).andExpect(jsonPath("$.length()").value(1));
        assertEquals(1, jdbc.queryForObject("select count(*) from cliente where arquivado_em is null", Integer.class));
    }
}
