package com.archmind.projetos;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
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

    private void trabalho(String projeto, String estado) {
        jdbc.update(
                "insert into trabalho_agente (id, escritorio_id, projeto_id, agente, pedido, estado, criado_por, criado_em)"
                        + " select gen_random_uuid(), p.escritorio_id, p.id, 'arquitetura', 'x', ?, (select id from usuario limit 1), now()"
                        + " from projeto p where p.id = ?::uuid",
                estado,
                projeto);
    }

    @Test
    void voltaEtapaComAsMesmasChecagensDoAvancar() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = criar(c, "Casa", Map.of("nome", "Maria"));
        mvc.perform(postJson("/api/projetos/" + p + "/voltar", Map.of("etapaAtual", "BRIEFING"), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("primeira_etapa"));
        mvc.perform(postJson("/api/projetos/" + p + "/avancar", Map.of("etapaAtual", "BRIEFING"), c))
                .andExpect(status().isOk());
        mvc.perform(postJson("/api/projetos/" + p + "/voltar", Map.of("etapaAtual", "ANTEPROJETO"), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("etapa_desatualizada"));
        mvc.perform(postJson("/api/projetos/" + p + "/voltar", Map.of("etapaAtual", "XIS"), c))
                .andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/projetos/" + p + "/voltar", Map.of("etapaAtual", "ESTUDO_PRELIMINAR"), outroEscritorio()))
                .andExpect(status().isNotFound());
        mvc.perform(postJson("/api/projetos/" + p + "/voltar", Map.of("etapaAtual", "ESTUDO_PRELIMINAR"), c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.etapa").value("BRIEFING"));
    }

    @Test
    void arquivaERestauraProjetoTrazendoOCliente() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = criar(c, "Casa", Map.of("nome", "Maria"));
        String cli = clienteDe(c, p);
        mvc.perform(postJson("/api/projetos/" + p + "/arquivar", Map.of(), outroEscritorio()))
                .andExpect(status().isNotFound());
        trabalho(p, "ANDANDO");
        mvc.perform(postJson("/api/projetos/" + p + "/arquivar", Map.of(), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("agente_trabalhando"));
        jdbc.update("update trabalho_agente set estado = 'DEVOLVIDO'");
        mvc.perform(postJson("/api/projetos/" + p + "/arquivar", Map.of(), c)).andExpect(status().isConflict());
        jdbc.update("update trabalho_agente set estado = 'PRONTO'");
        mvc.perform(postJson("/api/projetos/" + p + "/arquivar", Map.of(), c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.arquivadoEm").isNotEmpty());
        mvc.perform(getCom("/api/projetos", c)).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(getCom("/api/projetos?arquivados=true", c))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].arquivadoEm").isNotEmpty());
        mvc.perform(getCom("/api/projetos/" + p, c)).andExpect(status().isOk());
        mvc.perform(getCom("/api/projetos/" + p, c)).andExpect(jsonPath("$.cliente.arquivadoEm").doesNotExist());
        mvc.perform(postJson("/api/clientes/" + cli + "/arquivar", Map.of(), c)).andExpect(status().isOk());
        mvc.perform(getCom("/api/projetos/" + p, c)).andExpect(jsonPath("$.cliente.arquivadoEm").isNotEmpty());
        mvc.perform(postJson("/api/projetos/" + p + "/restaurar", Map.of(), c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.arquivadoEm").doesNotExist());
        mvc.perform(getCom("/api/clientes", c)).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(getCom("/api/projetos", c)).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void projetoArquivadoNaoEditaNemAvancaNemVolta() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = criar(c, "Casa", Map.of("nome", "Maria"));
        mvc.perform(putJson("/api/projetos/" + p, Map.of("nome", " Casa Nova "), c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Casa Nova"));
        mvc.perform(putJson("/api/projetos/" + p, Map.of("nome", " "), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.nome").exists());
        mvc.perform(postJson("/api/projetos/" + p + "/arquivar", Map.of(), c)).andExpect(status().isOk());
        mvc.perform(putJson("/api/projetos/" + p, Map.of("nome", "Z"), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("projeto_arquivado"));
        mvc.perform(postJson("/api/projetos/" + p + "/avancar", Map.of("etapaAtual", "BRIEFING"), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("projeto_arquivado"));
        mvc.perform(postJson("/api/projetos/" + p + "/voltar", Map.of("etapaAtual", "BRIEFING"), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("projeto_arquivado"));
    }

    @Test
    void agendaESugestaoIgnoramProjetoArquivado() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = criar(c, "Casa", Map.of("nome", "Maria"));
        mvc.perform(getCom("/api/agenda?de=2027-03-01&ate=2027-03-31", c))
                .andExpect(jsonPath("$.prazos.length()").value(1));
        mvc.perform(getCom("/api/estudio", c)).andExpect(jsonPath("$.sugestoes.arquitetura").exists());
        mvc.perform(postJson("/api/projetos/" + p + "/arquivar", Map.of(), c)).andExpect(status().isOk());
        mvc.perform(getCom("/api/agenda?de=2027-03-01&ate=2027-03-31", c))
                .andExpect(jsonPath("$.prazos.length()").value(0));
        mvc.perform(getCom("/api/estudio", c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sugestoes.arquitetura").doesNotExist())
                .andExpect(jsonPath("$.trabalhos.length()").value(0));
        trabalho(p, "PRONTO");
        mvc.perform(getCom("/api/estudio", c)).andExpect(jsonPath("$.trabalhos.length()").value(0));
        mvc.perform(postJson("/api/projetos/" + p + "/restaurar", Map.of(), c)).andExpect(status().isOk());
        mvc.perform(getCom("/api/estudio", c)).andExpect(jsonPath("$.trabalhos.length()").value(1));
    }

    private void arquivarNoBanco(String p) {
        jdbc.update("update projeto set arquivado_em = now() where id = ?::uuid", p);
    }

    private int contar(String tabela) {
        return jdbc.queryForObject("select count(*) from " + tabela, Integer.class);
    }

    @Test
    void projetoArquivadoRecusaItensNovosEMantemOsExistentes() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = criar(c, "Casa", Map.of("nome", "Maria"));
        String outro = criar(c, "Outra", Map.of("nome", "Joao"));
        // itens que já estão no projeto antes de arquivar
        Map<String, Object> comp = new LinkedHashMap<>();
        comp.put("titulo", "Visita");
        comp.put("tipo", "VISITA");
        comp.put("dia", "2027-03-02");
        comp.put("inicio", "09:00");
        comp.put("fim", "10:00");
        comp.put("projetoId", p);
        String compId = json.readTree(mvc.perform(postJson("/api/compromissos", comp, c))
                        .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString())
                .get("id").asString();
        Map<String, Object> compOutro = new LinkedHashMap<>(comp);
        compOutro.put("projetoId", outro);
        String compOutroId = json.readTree(mvc.perform(postJson("/api/compromissos", compOutro, c))
                        .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString())
                .get("id").asString();
        Map<String, Object> conta = new LinkedHashMap<>();
        conta.put("tipo", "PAGAR");
        conta.put("descricao", "Gesso");
        conta.put("valorCentavos", 1000);
        conta.put("vencimento", "2027-01-05");
        conta.put("projetoId", p);
        String contaId = json.readTree(mvc.perform(postJson("/api/contas", conta, c))
                        .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString())
                .get(0).get("id").asString();
        String tarefaId = json.readTree(mvc.perform(postJson("/api/tarefas", Map.of("titulo", "Medir", "projetoId", p), c))
                        .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString())
                .get("id").asString();
        arquivarNoBanco(p);

        mvc.perform(postJson("/api/estudio/trabalhos", Map.of("agente", "arquitetura", "projetoId", p, "pedido", "faz"), c))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("projeto_arquivado"));
        mvc.perform(multipart("/api/projetos/" + p + "/arquivos")
                        .file(new org.springframework.mock.web.MockMultipartFile("arquivo", "a.pdf", "application/pdf", new byte[] {1}))
                        .cookie(c))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("projeto_arquivado"));
        mvc.perform(postJson("/api/tarefas", Map.of("titulo", "Nova", "projetoId", p), c))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("projeto_arquivado"));
        mvc.perform(postJson("/api/compromissos", comp, c))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("projeto_arquivado"));
        mvc.perform(postJson("/api/contas", conta, c))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("projeto_arquivado"));
        assertEquals(0, contar("trabalho_agente"));
        assertEquals(1, contar("conta"));
        assertEquals(1, contar("tarefa"));

        // item que já está no arquivado segue editável; mover para ele não
        Map<String, Object> edicao = new LinkedHashMap<>(comp);
        edicao.put("titulo", "Visita 2");
        mvc.perform(putJson("/api/compromissos/" + compId, edicao, c))
                .andExpect(status().isOk()).andExpect(jsonPath("$.titulo").value("Visita 2"));
        Map<String, Object> mover = new LinkedHashMap<>(compOutro);
        mover.put("projetoId", p);
        mvc.perform(putJson("/api/compromissos/" + compOutroId, mover, c))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("projeto_arquivado"));
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/tarefas/" + tarefaId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"concluida\": true}")
                        .cookie(c))
                .andExpect(status().isOk());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/contas/" + contaId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"baixada\": true}")
                        .cookie(c))
                .andExpect(status().isOk());
        mvc.perform(getCom("/api/contas", c)).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void trabalhoDeProjetoArquivadoNaoAndaNemCriaNada() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = criar(c, "Casa", Map.of("nome", "Maria"));
        trabalho(p, "PRONTO");
        arquivarNoBanco(p);
        String t = jdbc.queryForObject("select id::text from trabalho_agente", String.class);
        int tarefas = contar("tarefa");
        mvc.perform(postJson("/api/estudio/trabalhos/" + t + "/aprovar", Map.of(), c))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("projeto_arquivado"));
        mvc.perform(postJson("/api/estudio/trabalhos/" + t + "/devolver", Map.of("comentario", "refaz"), c))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("projeto_arquivado"));
        mvc.perform(postJson("/api/estudio/trabalhos/" + t + "/decisao", Map.of("achado", 1, "decisao", "CORRIGIR"), c))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("projeto_arquivado"));
        jdbc.update("update trabalho_agente set estado = 'FALHOU'");
        mvc.perform(postJson("/api/estudio/trabalhos/" + t + "/tentar", Map.of(), c))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("projeto_arquivado"));
        assertEquals(1, contar("trabalho_agente"));
        assertEquals(tarefas, contar("tarefa"));
        assertEquals("FALHOU", jdbc.queryForObject("select estado from trabalho_agente", String.class));
    }

    @Test
    void arquivarEPedirTrabalhoAoMesmoTempoFicaCoerente() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        var pool = java.util.concurrent.Executors.newFixedThreadPool(2);
        try {
            for (int i = 0; i < 6; i++) {
                String p = criar(c, "Casa " + i, Map.of("nome", "Cli " + i));
                var largada = new java.util.concurrent.CountDownLatch(1);
                var arquivar = pool.submit(() -> {
                    largada.await();
                    return mvc.perform(postJson("/api/projetos/" + p + "/arquivar", Map.of(), c))
                            .andReturn().getResponse().getStatus();
                });
                var pedir = pool.submit(() -> {
                    largada.await();
                    return mvc.perform(postJson(
                                    "/api/estudio/trabalhos",
                                    Map.of("agente", "arquitetura", "projetoId", p, "pedido", "faz"),
                                    c))
                            .andReturn().getResponse().getStatus();
                });
                largada.countDown();
                int sArq = arquivar.get();
                int sPed = pedir.get();
                boolean arquivado = jdbc.queryForObject(
                        "select arquivado_em is not null from projeto where id = ?::uuid", Boolean.class, p);
                int trabalhos = jdbc.queryForObject(
                        "select count(*) from trabalho_agente where projeto_id = ?::uuid", Integer.class, p);
                if (trabalhos == 1) {
                    assertEquals(201, sPed);
                    assertEquals(409, sArq);
                    assertTrue(!arquivado);
                } else {
                    assertEquals(0, trabalhos);
                    assertEquals(200, sArq);
                    assertEquals(409, sPed);
                    assertTrue(arquivado);
                }
            }
        } finally {
            pool.shutdownNow();
        }
    }
}
