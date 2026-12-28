package com.archmind.financeiro;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.archmind.acesso.AcessoBase;
import jakarta.servlet.http.Cookie;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class ContasTest extends AcessoBase {

    private MockHttpServletRequestBuilder patchJson(String url, Object corpo, Cookie... c) throws Exception {
        return patch(url).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(corpo))
                .cookie(c);
    }

    private Map<String, Object> conta(String tipo, long valor, String vencimento) {
        Map<String, Object> m = new HashMap<>();
        m.put("tipo", tipo);
        m.put("descricao", "Conta");
        m.put("valorCentavos", valor);
        m.put("vencimento", vencimento);
        return m;
    }

    private Map<String, Object> comValor(Object valor) {
        Map<String, Object> m = conta("PAGAR", 1, "2027-01-01");
        m.put("valorCentavos", valor);
        return m;
    }

    private Map<String, Object> comRepeticao(Map<String, Object> m, String modo, Object quantidade) {
        m.put("repeticao", Map.of("modo", modo, "quantidade", quantidade));
        return m;
    }

    private String criarUma(Cookie c, Map<String, Object> corpo) throws Exception {
        MvcResult r = mvc.perform(postJson("/api/contas", corpo, c))
                .andExpect(status().isCreated())
                .andReturn();
        return json.readTree(r.getResponse().getContentAsString()).get(0).get("id").asString();
    }

    private String projeto(Cookie c, String nome) throws Exception {
        MvcResult r = mvc.perform(postJson(
                        "/api/projetos",
                        Map.of("nome", nome, "prazo", "2027-03-10", "areaM2", 100, "cliente", Map.of("nome", "Maria")),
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
    void criaUnicaComEMSemProjeto() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(getCom("/api/contas", c)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        String p = projeto(c, "Casa A");
        Map<String, Object> com = conta("RECEBER", 150000, "2027-01-10");
        com.put("projetoId", p);
        com.put("descricao", "  Entrada  ");
        criarUma(c, com);
        criarUma(c, conta("PAGAR", 62000, "2027-01-05"));
        mvc.perform(getCom("/api/contas", c))
                .andExpect(jsonPath("$[0].tipo").value("PAGAR"))
                .andExpect(jsonPath("$[0].projeto").doesNotExist())
                .andExpect(jsonPath("$[0].parcela").doesNotExist())
                .andExpect(jsonPath("$[1].descricao").value("Entrada"))
                .andExpect(jsonPath("$[1].valorCentavos").value(150000))
                .andExpect(jsonPath("$[1].projeto.nome").value("Casa A"))
                .andExpect(jsonPath("$[1].projeto.cliente").value("Maria"))
                .andExpect(jsonPath("$[1].baixada").value(false));
    }

    @Test
    void parceladaDividePorCentavosEUltimaLevaSobra() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(postJson("/api/contas", comRepeticao(conta("RECEBER", 1000, "2027-01-31"), "PARCELADA", 3), c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].valorCentavos").value(333))
                .andExpect(jsonPath("$[1].valorCentavos").value(333))
                .andExpect(jsonPath("$[2].valorCentavos").value(334))
                .andExpect(jsonPath("$[0].parcela.numero").value(1))
                .andExpect(jsonPath("$[2].parcela.total").value(3))
                .andExpect(jsonPath("$[0].vencimento").value("2027-01-31"))
                .andExpect(jsonPath("$[1].vencimento").value("2027-02-28"))
                .andExpect(jsonPath("$[2].vencimento").value("2027-03-31"));
    }

    @Test
    void mensalMantemValorEDiaEmAnoBissexto() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(postJson("/api/contas", comRepeticao(conta("PAGAR", 5000, "2027-12-29"), "MENSAL", 3), c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$[0].valorCentavos").value(5000))
                .andExpect(jsonPath("$[2].valorCentavos").value(5000))
                .andExpect(jsonPath("$[1].vencimento").value("2028-01-29"))
                .andExpect(jsonPath("$[2].vencimento").value("2028-02-29"));
    }

    @Test
    void baixaEDesfazIdempotenteEExcluiSoUma() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = criarUma(c, comRepeticao(conta("RECEBER", 1000, "2027-01-10"), "MENSAL", 2));
        mvc.perform(patchJson("/api/contas/" + id, Map.of("baixada", true), c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.baixada").value(true));
        String primeira = jdbc.queryForObject("select baixa_em::text from conta where id = ?::uuid", String.class, id);
        relogio.avancar(java.time.Duration.ofHours(1));
        mvc.perform(patchJson("/api/contas/" + id, Map.of("baixada", true), c)).andExpect(status().isOk());
        Assertions.assertEquals(
                primeira, jdbc.queryForObject("select baixa_em::text from conta where id = ?::uuid", String.class, id));
        mvc.perform(patchJson("/api/contas/" + id, Map.of("baixada", false), c))
                .andExpect(jsonPath("$.baixada").value(false));
        mvc.perform(patchJson("/api/contas/" + id, Map.of("baixada", false), c)).andExpect(status().isOk());
        mvc.perform(deleteCom("/api/contas/" + id, c)).andExpect(status().isNoContent());
        mvc.perform(deleteCom("/api/contas/" + id, c))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("conta_nao_encontrada"));
        mvc.perform(getCom("/api/contas", c)).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void semSessaoDa401EEquipeDa403() throws Exception {
        mvc.perform(getCom("/api/contas")).andExpect(status().isUnauthorized());
        mvc.perform(postJson("/api/contas", conta("PAGAR", 100, "2027-01-01"))).andExpect(status().isUnauthorized());
        Cookie titular = criarContaTitular("ana@studio.com");
        String id = criarUma(titular, conta("PAGAR", 100, "2027-01-01"));
        Cookie equipe = criarMembro(titular, "bia@studio.com", "EQUIPE");
        mvc.perform(getCom("/api/contas", equipe))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.erro").value("sem_permissao"));
        mvc.perform(postJson("/api/contas", conta("PAGAR", 100, "2027-01-01"), equipe))
                .andExpect(status().isForbidden());
        mvc.perform(patchJson("/api/contas/" + id, Map.of("baixada", true), equipe))
                .andExpect(status().isForbidden());
        mvc.perform(deleteCom("/api/contas/" + id, equipe)).andExpect(status().isForbidden());
    }

    @Test
    void outroEscritorioNaoVeNemAlteraNemUsaProjeto() throws Exception {
        Cookie ana = criarContaTitular("ana@studio.com");
        String p = projeto(ana, "Casa A");
        String id = criarUma(ana, conta("PAGAR", 100, "2027-01-01"));
        Cookie ze = outroEscritorio();
        mvc.perform(getCom("/api/contas", ze)).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(patchJson("/api/contas/" + id, Map.of("baixada", true), ze))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("conta_nao_encontrada"));
        mvc.perform(deleteCom("/api/contas/" + id, ze)).andExpect(status().isNotFound());
        Map<String, Object> alheio = conta("PAGAR", 100, "2027-01-01");
        alheio.put("projetoId", p);
        mvc.perform(postJson("/api/contas", alheio, ze))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("projeto_invalido"));
        alheio.put("projetoId", java.util.UUID.randomUUID().toString());
        mvc.perform(postJson("/api/contas", alheio, ana)).andExpect(status().isNotFound());
        Assertions.assertEquals(1, jdbc.queryForObject("select count(*) from conta", Integer.class));
        mvc.perform(getCom("/api/contas", ana)).andExpect(jsonPath("$[0].baixada").value(false));
    }

    @Test
    void validacoes() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        Map<String, Object> m = conta("PAGAR", 100, "2027-01-01");
        m.put("descricao", "   ");
        mvc.perform(postJson("/api/contas", m, c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.descricao").exists());
        m.put("descricao", "a".repeat(201));
        mvc.perform(postJson("/api/contas", m, c)).andExpect(status().isBadRequest());
        m.put("descricao", "a".repeat(200));
        mvc.perform(postJson("/api/contas", m, c)).andExpect(status().isCreated());
        for (Object valor : new Object[] {0, -1, 1000000000L, 1.5, "10"}) {
            mvc.perform(postJson("/api/contas", comValor(valor), c))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.campos.valorCentavos").exists());
        }
        mvc.perform(postJson("/api/contas", conta("PAGAR", 999999999L, "2027-01-01"), c))
                .andExpect(status().isCreated());
        mvc.perform(postJson("/api/contas", conta("OUTRO", 100, "2027-01-01"), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.tipo").exists());
        mvc.perform(postJson("/api/contas", conta("PAGAR", 100, "ontem"), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.vencimento").exists());
        mvc.perform(postJson("/api/contas", comRepeticao(conta("PAGAR", 1000, "2027-01-01"), "MENSAL", 1), c))
                .andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/contas", comRepeticao(conta("PAGAR", 1000, "2027-01-01"), "MENSAL", 61), c))
                .andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/contas", comRepeticao(conta("PAGAR", 1000, "2027-01-01"), "ANUAL", 3), c))
                .andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/contas", comRepeticao(conta("PAGAR", 5, "2027-01-01"), "PARCELADA", 6), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.valorCentavos").exists());
        mvc.perform(postJson("/api/contas", comRepeticao(conta("PAGAR", 6, "2027-01-01"), "PARCELADA", 6), c))
                .andExpect(status().isCreated());
        mvc.perform(postJson("/api/contas", comRepeticao(conta("PAGAR", 5, "2027-01-01"), "MENSAL", 60), c))
                .andExpect(status().isCreated());
        Assertions.assertEquals(2 + 6 + 60, jdbc.queryForObject("select count(*) from conta", Integer.class));
        String id = criarUma(c, conta("PAGAR", 100, "2027-01-01"));
        mvc.perform(patchJson("/api/contas/" + id, Map.of(), c)).andExpect(status().isBadRequest());
        mvc.perform(patchJson("/api/contas/" + id, Map.of("baixada", "sim"), c)).andExpect(status().isBadRequest());
        mvc.perform(patchJson("/api/contas/nao-uuid", Map.of("baixada", true), c))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("conta_nao_encontrada"));
        mvc.perform(deleteCom("/api/contas/nao-uuid", c)).andExpect(status().isNotFound());
    }

    @Test
    void contraparteENome() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        Map<String, Object> m = conta("RECEBER", 100, "2027-01-01");
        m.put("contraparte", "  Maria Souza  ");
        mvc.perform(postJson("/api/contas", comRepeticao(m, "MENSAL", 2), c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$[0].contraparte").value("Maria Souza"))
                .andExpect(jsonPath("$[1].contraparte").value("Maria Souza"))
                .andExpect(jsonPath("$[1].nome").value("Maria Souza"));
        Map<String, Object> vazio = conta("PAGAR", 100, "2027-01-02");
        vazio.put("contraparte", "   ");
        mvc.perform(postJson("/api/contas", vazio, c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$[0].contraparte").doesNotExist())
                .andExpect(jsonPath("$[0].nome").value("Conta"));
        Map<String, Object> comProjeto = conta("RECEBER", 100, "2027-01-03");
        comProjeto.put("projetoId", projeto(c, "Casa A"));
        mvc.perform(postJson("/api/contas", comProjeto, c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$[0].nome").value("Maria"));
        m.remove("repeticao");
        m.put("contraparte", "a".repeat(120));
        mvc.perform(postJson("/api/contas", m, c)).andExpect(status().isCreated());
        m.put("contraparte", "a".repeat(121));
        mvc.perform(postJson("/api/contas", m, c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.contraparte").value("Informe até 120 caracteres"));
        Cookie ze = outroEscritorio();
        mvc.perform(getCom("/api/contas", ze)).andExpect(jsonPath("$.length()").value(0));
    }
}
