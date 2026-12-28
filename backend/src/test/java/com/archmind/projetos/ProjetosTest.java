package com.archmind.projetos;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.archmind.acesso.AcessoBase;
import jakarta.servlet.http.Cookie;
import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

class ProjetosTest extends AcessoBase {

    private Map<String, Object> corpo(String nome, Object cliente) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("nome", nome);
        m.put("prazo", "2027-03-10");
        m.put("areaM2", 120.5);
        if (cliente instanceof String id) {
            m.put("clienteId", id);
        } else {
            m.put("cliente", cliente);
        }
        return m;
    }

    private String criar(Cookie c, String nome, Object cliente) throws Exception {
        MvcResult r = mvc.perform(postJson("/api/projetos", corpo(nome, cliente), c))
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

    private int total(String tabela) {
        return jdbc.queryForObject("select count(*) from " + tabela, Integer.class);
    }

    @Test
    void criaListaEAbre() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(getCom("/api/projetos", c)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        String id = criar(c, "Casa B", Map.of("nome", " Maria ", "email", "m@x.com"));
        criar(c, "Casa A", Map.of("nome", "João"));
        mvc.perform(getCom("/api/projetos/" + id, c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.etapa").value("BRIEFING"))
                .andExpect(jsonPath("$.cliente.nome").value("Maria"))
                .andExpect(jsonPath("$.cliente.email").value("m@x.com"))
                .andExpect(jsonPath("$.areaM2").value(120.5))
                .andExpect(jsonPath("$.prazo").value("2027-03-10"));
        mvc.perform(getCom("/api/projetos", c))
                .andExpect(jsonPath("$[0].nome").value("Casa A"))
                .andExpect(jsonPath("$[1].nome").value("Casa B"));
        mvc.perform(getCom("/api/clientes", c))
                .andExpect(jsonPath("$[0].nome").value("João"))
                .andExpect(jsonPath("$[1].nome").value("Maria"));
        String clienteId = json.readTree(mvc.perform(getCom("/api/clientes", c))
                        .andReturn().getResponse().getContentAsString())
                .get(0).get("id").asString();
        criar(c, "Casa C", clienteId);
        assertEquals(2, total("cliente"));
    }

    @Test
    void avancaPorTodasAsEtapasEParaEmObra() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = criar(c, "Casa", Map.of("nome", "Maria"));
        String[] etapas = {"BRIEFING", "ESTUDO_PRELIMINAR", "ANTEPROJETO", "EXECUTIVO", "OBRA"};
        for (int i = 0; i < 4; i++) {
            mvc.perform(postJson("/api/projetos/" + id + "/avancar", Map.of("etapaAtual", etapas[i]), c))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.etapa").value(etapas[i + 1]));
        }
        mvc.perform(postJson("/api/projetos/" + id + "/avancar", Map.of("etapaAtual", "OBRA"), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("ultima_etapa"));
    }

    @Test
    void etapaDesatualizadaEInvalida() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = criar(c, "Casa", Map.of("nome", "Maria"));
        mvc.perform(postJson("/api/projetos/" + id + "/avancar", Map.of("etapaAtual", "BRIEFING"), c))
                .andExpect(status().isOk());
        mvc.perform(postJson("/api/projetos/" + id + "/avancar", Map.of("etapaAtual", "BRIEFING"), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("etapa_desatualizada"));
        mvc.perform(postJson("/api/projetos/" + id + "/avancar", Map.of("etapaAtual", "OBRA"), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("etapa_desatualizada"));
        mvc.perform(postJson("/api/projetos/" + id + "/avancar", Map.of("etapaAtual", "XIS"), c))
                .andExpect(status().isBadRequest());
        mvc.perform(getCom("/api/projetos/" + id, c)).andExpect(jsonPath("$.etapa").value("ESTUDO_PRELIMINAR"));
    }

    @Test
    void semSessaoE401() throws Exception {
        mvc.perform(getCom("/api/projetos")).andExpect(status().isUnauthorized());
        mvc.perform(getCom("/api/clientes")).andExpect(status().isUnauthorized());
        mvc.perform(getCom("/api/projetos/x")).andExpect(status().isUnauthorized());
        mvc.perform(postJson("/api/projetos", Map.of())).andExpect(status().isUnauthorized());
        mvc.perform(postJson("/api/projetos/x/avancar", Map.of())).andExpect(status().isUnauthorized());
    }

    @Test
    void escritoriosSaoIsolados() throws Exception {
        Cookie a = criarContaTitular("ana@studio.com");
        Cookie b = outroEscritorio();
        String id = criar(a, "Casa", Map.of("nome", "Maria"));
        String clienteId = json.readTree(mvc.perform(getCom("/api/clientes", a))
                        .andReturn().getResponse().getContentAsString())
                .get(0).get("id").asString();

        mvc.perform(getCom("/api/projetos", b)).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(getCom("/api/clientes", b)).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(getCom("/api/projetos/" + id, b))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("projeto_nao_encontrado"));
        mvc.perform(postJson("/api/projetos/" + id + "/avancar", Map.of("etapaAtual", "BRIEFING"), b))
                .andExpect(status().isNotFound());
        mvc.perform(postJson("/api/projetos", corpo("Intruso", clienteId), b))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("cliente_invalido"));
        mvc.perform(getCom("/api/projetos/" + id, a)).andExpect(jsonPath("$.etapa").value("BRIEFING"));
    }

    @Test
    void validacoes() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(postJson("/api/projetos", Map.of(), c)).andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/projetos", corpo(" ", Map.of("nome", "M")), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.nome").exists());
        mvc.perform(postJson("/api/projetos", corpo("x".repeat(121), Map.of("nome", "M")), c))
                .andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/projetos", corpo("x".repeat(120), Map.of("nome", "M")), c))
                .andExpect(status().isCreated());

        for (Object area : new Object[] {0, -3, 10.123}) {
            Map<String, Object> m = corpo("P", Map.of("nome", "M"));
            m.put("areaM2", area);
            mvc.perform(postJson("/api/projetos", m, c))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.campos.areaM2").exists());
        }
        Map<String, Object> semPrazo = corpo("P", Map.of("nome", "M"));
        semPrazo.remove("prazo");
        mvc.perform(postJson("/api/projetos", semPrazo, c)).andExpect(status().isBadRequest());
        semPrazo.put("prazo", "10/03/2027");
        mvc.perform(postJson("/api/projetos", semPrazo, c)).andExpect(status().isBadRequest());
        // limites do cliente
        String email254 = "a".repeat(254 - 7) + "@ex.com";
        String email255 = "a".repeat(255 - 7) + "@ex.com";
        assertEquals(254, email254.length());
        mvc.perform(postJson("/api/projetos", corpo("P", Map.of("nome", "M", "email", email254)), c))
                .andExpect(status().isCreated());
        mvc.perform(postJson("/api/projetos", corpo("P", Map.of("nome", "M", "email", email255)), c))
                .andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/projetos", corpo("P", Map.of("nome", "c".repeat(120))), c))
                .andExpect(status().isCreated());
        mvc.perform(postJson("/api/projetos", corpo("P", Map.of("nome", "c".repeat(121))), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.clienteNome").exists());
        mvc.perform(postJson("/api/projetos", corpo("P", Map.of("nome", "M", "telefone", "1".repeat(31))), c))
                .andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/projetos", corpo("P", Map.of("nome", "M", "telefone", "1".repeat(30))), c))
                .andExpect(status().isCreated());
        mvc.perform(postJson("/api/projetos", corpo("P", Map.of("nome", "M", "email", "ruim")), c))
                .andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/projetos", corpo("P", Map.of("nome", "")), c)).andExpect(status().isBadRequest());

        // sem cliente, com os dois, id mal formado
        Map<String, Object> sem = corpo("P", Map.of("nome", "M"));
        sem.remove("cliente");
        mvc.perform(postJson("/api/projetos", sem, c)).andExpect(status().isBadRequest());
        Map<String, Object> ambos = corpo("P", Map.of("nome", "M"));
        ambos.put("clienteId", java.util.UUID.randomUUID().toString());
        mvc.perform(postJson("/api/projetos", ambos, c)).andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/projetos", corpo("P", "nao-e-uuid"), c)).andExpect(status().isBadRequest());
    }

    @Test
    void projetoInvalidoComClienteNovoNaoGravaCliente() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        Map<String, Object> m = corpo("P", Map.of("nome", "Maria"));
        m.put("areaM2", 0);
        mvc.perform(postJson("/api/projetos", m, c)).andExpect(status().isBadRequest());
        assertEquals(0, total("cliente"));
        assertEquals(0, total("projeto"));
    }

    @Test
    void idQueNaoEUuidDa404() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(getCom("/api/projetos/abc", c))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("projeto_nao_encontrado"));
        mvc.perform(postJson("/api/projetos/abc/avancar", Map.of("etapaAtual", "BRIEFING"), c))
                .andExpect(status().isNotFound());
    }

    @Test
    void equipeTambemUsa() throws Exception {
        Cookie t = criarContaTitular("ana@studio.com");
        Cookie e = criarMembro(t, "bia@studio.com", "EQUIPE");
        criar(e, "Casa", Map.of("nome", "Maria"));
        mvc.perform(getCom("/api/projetos", t)).andExpect(jsonPath("$.length()").value(1));
    }
}
