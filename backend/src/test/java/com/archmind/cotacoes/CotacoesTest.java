package com.archmind.cotacoes;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.archmind.acesso.AcessoBase;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

class CotacoesTest extends AcessoBase {

    // 2026-12-29T01:30Z = 2026-12-28 22:30 em America/Sao_Paulo
    private static final Instant MEIA_NOITE_UTC = Instant.parse("2026-12-29T01:30:00Z");

    private Map<String, Object> corpo(String nome, String titulo) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("solicitante", Map.of("nome", nome));
        m.put("titulo", titulo);
        m.put("canal", "WHATSAPP");
        return m;
    }

    private String criar(Cookie c, Map<String, Object> corpo) throws Exception {
        MvcResult r = mvc.perform(postJson("/api/cotacoes", corpo, c))
                .andExpect(status().isCreated())
                .andReturn();
        return json.readTree(r.getResponse().getContentAsString()).get("id").asString();
    }

    private void prazo(Cookie c, String id, String dia, int esperado) throws Exception {
        mvc.perform(put("/api/cotacoes/" + id + "/prazo")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dia\":\"" + dia + "\"}")
                        .cookie(c))
                .andExpect(status().is(esperado));
    }

    private void acao(Cookie c, String id, String acao, int esperado) throws Exception {
        mvc.perform(postJson("/api/cotacoes/" + id + "/" + acao, Map.of(), c)).andExpect(status().is(esperado));
    }

    private void valor(Cookie c, String id, long centavos) throws Exception {
        mvc.perform(put("/api/cotacoes/" + id + "/valores")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"estudo\":" + centavos + "}")
                        .cookie(c))
                .andExpect(status().isOk());
    }

    private org.springframework.test.web.servlet.ResultActions valores(Cookie c, String id, String corpo)
            throws Exception {
        return mvc.perform(put("/api/cotacoes/" + id + "/valores")
                .contentType(MediaType.APPLICATION_JSON)
                .content(corpo)
                .cookie(c));
    }

    @Test
    void valoresTotalEEnvio() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        Cookie equipe = criarMembro(c, "bia@studio.com", "EQUIPE");
        Cookie outro = outroEscritorio();
        String id = criar(c, corpo("Maria", "Casa"));
        mvc.perform(getCom("/api/cotacoes/" + id, c))
                .andExpect(jsonPath("$.valores.estudo").isEmpty())
                .andExpect(jsonPath("$.totalCentavos").isEmpty());
        valores(c, id, "{\"levantamento\":150000,\"estudo\":250050,\"anteprojeto\":null}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valores.levantamento").value(150000))
                .andExpect(jsonPath("$.valores.anteprojeto").isEmpty())
                .andExpect(jsonPath("$.totalCentavos").value(400050));
        valores(c, id, "{\"levantamento\":-1,\"estudo\":10000000000,\"executivo\":1.5}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.levantamento").value("Informe um valor entre R$ 0,00 e R$ 99.999.999,99"))
                .andExpect(jsonPath("$.campos.estudo").exists())
                .andExpect(jsonPath("$.campos.executivo").exists());
        valores(c, id, "{\"levantamento\":0}").andExpect(status().isOk()).andExpect(jsonPath("$.totalCentavos").value(0));
        prazo(c, id, "2099-01-01", 200);
        acao(c, id, "enviado", 400);
        mvc.perform(postJson("/api/cotacoes/" + id + "/enviado", Map.of(), c))
                .andExpect(jsonPath("$.campos.valores").value("Informe ao menos um valor"));
        valores(c, id, "{\"executivo\":9999999999}").andExpect(status().isOk());
        valores(equipe, id, "{}").andExpect(status().isForbidden());
        valores(outro, id, "{}").andExpect(status().isNotFound());
        acao(equipe, id, "enviado", 403);
        acao(outro, id, "enviado", 404);
        acao(equipe, id, "aceitar", 403);
        acao(outro, id, "aceitar", 404);
        acao(c, id, "enviado", 200);
        valores(c, id, "{\"estudo\":1}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("situacao_invalida"));
        valores(c, "00000000-0000-0000-0000-000000000000", "{}").andExpect(status().isNotFound());
        String r = criar(c, corpo("Rita", "Recusada"));
        acao(c, r, "recusar", 200);
        valores(c, r, "{\"estudo\":1}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("situacao_invalida"));
        edit(c, r, "{\"titulo\":\"x\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("situacao_invalida"));
        edit(c, id, "{\"titulo\":\"Ainda aguardando\"}").andExpect(status().isOk());
    }

    @Test
    void aceiteSemDadosEEditarPedido() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        Cookie equipe = criarMembro(c, "bia@studio.com", "EQUIPE");
        Cookie outro = outroEscritorio();
        String id = criar(c, corpo("Maria", "Casa"));
        String json1 = "{\"titulo\":\"  Casa nova \",\"descricao\":\"Vista\",\"areaM2\":70.5,"
                + "\"inicioDesejado\":\"março\",\"canal\":\"EMAIL\",\"solicitante\":{\"email\":\"m@x.com\"}}";
        edit(c, id, json1)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titulo").value("Casa nova"))
                .andExpect(jsonPath("$.areaM2").value(70.5))
                .andExpect(jsonPath("$.canal").value("EMAIL"))
                .andExpect(jsonPath("$.solicitante.nome").value("Maria"))
                .andExpect(jsonPath("$.solicitante.email").value("m@x.com"));
        edit(c, id, "{\"descricao\":null,\"areaM2\":null}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.descricao").isEmpty())
                .andExpect(jsonPath("$.areaM2").isEmpty())
                .andExpect(jsonPath("$.titulo").value("Casa nova"));
        edit(c, id, "{}").andExpect(status().isBadRequest());
        edit(c, id, "{\"titulo\":\" \",\"canal\":\"FAX\",\"areaM2\":0,\"solicitante\":{\"email\":\"xx\"}}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.titulo").exists())
                .andExpect(jsonPath("$.campos.canal").exists())
                .andExpect(jsonPath("$.campos.areaM2").exists())
                .andExpect(jsonPath("$.campos.solicitanteEmail").exists());
        edit(equipe, id, "{\"titulo\":\"x\"}").andExpect(status().isForbidden());
        edit(outro, id, "{\"titulo\":\"x\"}").andExpect(status().isNotFound());

        prazo(c, id, "2099-01-01", 200);
        valor(c, id, 5000);
        acao(c, id, "enviado", 200);
        edit(c, id, "{\"titulo\":\"Casa\"}").andExpect(status().isOk());
        // sem corpo e sem Content-Type
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(
                                "/api/cotacoes/" + id + "/aceitar")
                        .cookie(c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cotacao.situacao").value("ACEITO"))
                .andExpect(jsonPath("$.projeto.prazo").isEmpty())
                .andExpect(jsonPath("$.projeto.areaM2").isEmpty())
                .andExpect(jsonPath("$.projeto.nome").value("Maria"))
                .andExpect(jsonPath("$.projeto.tipo").value("Casa"));
        edit(c, id, "{\"titulo\":\"Outra\"}").andExpect(status().isConflict());
        String b = criar(c, corpo("Bia", "Pedido registrado à mão"));
        prazo(c, b, "2099-01-01", 200);
        valor(c, b, 5000);
        acao(c, b, "enviado", 200);
        mvc.perform(postJson("/api/cotacoes/" + b + "/aceitar", Map.of("prazo", "2099-02-01", "areaM2", 60), c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.projeto.nome").value("Bia"))
                .andExpect(jsonPath("$.projeto.tipo").isEmpty())
                .andExpect(jsonPath("$.projeto.prazo").value("2099-02-01"))
                .andExpect(jsonPath("$.projeto.areaM2").value(60));
        mvc.perform(getCom("/api/projetos", c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[1].prazo").isEmpty());
    }

    private org.springframework.test.web.servlet.ResultActions edit(Cookie c, String id, String corpo)
            throws Exception {
        return mvc.perform(put("/api/cotacoes/" + id)
                .contentType(MediaType.APPLICATION_JSON)
                .content(corpo)
                .cookie(c));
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
    void criaComESemOpcionaisEIdExternoRepetido() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(postJson("/api/cotacoes", corpo("  Maria  ", " Casa "), c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.situacao").value("NOVO"))
                .andExpect(jsonPath("$.titulo").value("Casa"))
                .andExpect(jsonPath("$.solicitante.nome").value("Maria"))
                .andExpect(jsonPath("$.solicitante.email").isEmpty())
                .andExpect(jsonPath("$.areaM2").isEmpty())
                .andExpect(jsonPath("$.prazoOrcamento").isEmpty());
        relogio.avancar(java.time.Duration.ofMinutes(1));
        Map<String, Object> cheio = corpo("Joao", "Reforma");
        cheio.put("solicitante", Map.of("nome", "Joao", "email", "j@x.com", "telefone", "11 9999"));
        cheio.put("descricao", "Cozinha");
        cheio.put("areaM2", 45.5);
        cheio.put("inicioDesejado", "março");
        cheio.put("contatoPreferido", "tarde");
        cheio.put("idExterno", "abc");
        mvc.perform(postJson("/api/cotacoes", cheio, c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.areaM2").value(45.5))
                .andExpect(jsonPath("$.idExterno").value("abc"));
        mvc.perform(postJson("/api/cotacoes", cheio, c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("pedido_duplicado"));
        Cookie outro = outroEscritorio();
        mvc.perform(postJson("/api/cotacoes", cheio, outro)).andExpect(status().isCreated());
        mvc.perform(getCom("/api/cotacoes", c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].titulo").value("Reforma"));
    }

    @Test
    void validaCampos() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        Map<String, Object> ruim = corpo(" ", "x".repeat(121));
        ruim.put("canal", "FAX");
        ruim.put("areaM2", 0);
        ruim.put("descricao", "d".repeat(2001));
        ruim.put("idExterno", "i".repeat(201));
        ruim.put("solicitante", Map.of("nome", " ", "email", "xx", "telefone", "1".repeat(31)));
        mvc.perform(postJson("/api/cotacoes", ruim, c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.solicitanteNome").exists())
                .andExpect(jsonPath("$.campos.solicitanteEmail").exists())
                .andExpect(jsonPath("$.campos.solicitanteTelefone").exists())
                .andExpect(jsonPath("$.campos.titulo").exists())
                .andExpect(jsonPath("$.campos.canal").exists())
                .andExpect(jsonPath("$.campos.areaM2").exists())
                .andExpect(jsonPath("$.campos.descricao").exists())
                .andExpect(jsonPath("$.campos.idExterno").exists());
    }

    @Test
    void caminhoCompletoComRelogioPertoDaMeiaNoiteUtc() throws Exception {
        relogio.fixar(MEIA_NOITE_UTC);
        Cookie c = criarContaTitular("ana@studio.com");
        Map<String, Object> m = corpo("Maria", "Casa Lago");
        m.put("solicitante", Map.of("nome", "Maria", "email", "m@x.com"));
        m.put("areaM2", 80);
        String id = criar(c, m);

        prazo(c, id, "2026-12-27", 400); // ontem em Sao Paulo
        prazo(c, id, "xx", 400);
        prazo(c, id, "2026-12-28", 200); // hoje em Sao Paulo (UTC já é dia 29)
        mvc.perform(postJson("/api/cotacoes/" + id + "/aceitar", Map.of("prazo", "2027-06-01"), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("situacao_invalida"));
        prazo(c, id, "2026-12-30", 200);
        valor(c, id, 1000);
        acao(c, id, "enviado", 200);
        acao(c, id, "enviado", 409);
        prazo(c, id, "2026-12-31", 409);

        mvc.perform(postJson("/api/cotacoes/" + id + "/aceitar", Map.of("prazo", "xx"), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.prazo").exists());
        mvc.perform(getCom("/api/cotacoes/" + id, c)).andExpect(jsonPath("$.situacao").value("AGUARDANDO"));
        mvc.perform(postJson("/api/cotacoes/" + id + "/aceitar", Map.of("prazo", "2027-06-01"), c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cotacao.situacao").value("ACEITO"))
                .andExpect(jsonPath("$.projeto.nome").value("Maria"))
                .andExpect(jsonPath("$.projeto.tipo").value("Casa Lago"))
                .andExpect(jsonPath("$.projeto.etapa").value("BRIEFING"))
                .andExpect(jsonPath("$.projeto.areaM2").value(80))
                .andExpect(jsonPath("$.projeto.cliente.nome").value("Maria"))
                .andExpect(jsonPath("$.cotacao.projetoId").isNotEmpty());
        acao(c, id, "recusar", 409);
        Integer clientes = jdbc.queryForObject("select count(*) from cliente", Integer.class);
        org.junit.jupiter.api.Assertions.assertEquals(1, clientes);
    }

    @Test
    void recusarEAceiteSemAreaNaoGravaNada() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String a = criar(c, corpo("Ana", "Sem área"));
        acao(c, a, "enviado", 409);
        prazo(c, a, "2099-01-01", 200);
        valor(c, a, 1000);
        acao(c, a, "enviado", 200);
        mvc.perform(postJson("/api/cotacoes/" + a + "/aceitar", Map.of("prazo", "2099-02-01", "areaM2", -1), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.areaM2").exists());
        mvc.perform(getCom("/api/cotacoes/" + a, c)).andExpect(jsonPath("$.situacao").value("AGUARDANDO"));
        org.junit.jupiter.api.Assertions.assertEquals(
                0, jdbc.queryForObject("select count(*) from cliente", Integer.class));
        mvc.perform(postJson("/api/cotacoes/" + a + "/aceitar", Map.of("prazo", "2099-02-01", "areaM2", 60), c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.projeto.areaM2").value(60));
        String b = criar(c, corpo("Bia", "Recusa"));
        acao(c, b, "recusar", 200);
        acao(c, b, "recusar", 409);
        prazo(c, b, "2099-01-01", 409);
    }

    @Test
    void avisosEAgendaComRelogioPertoDaMeiaNoiteUtc() throws Exception {
        relogio.fixar(MEIA_NOITE_UTC);
        Cookie c = criarContaTitular("ana@studio.com");
        String atrasado = criar(c, corpo("Atrasado", "A"));
        String hoje = criar(c, corpo("Hoje", "B"));
        String amanha = criar(c, corpo("Amanha", "C"));
        String longe = criar(c, corpo("Longe", "D"));
        String nova = criar(c, corpo("Nova", "E"));
        // prazo no passado só entra direto no banco
        prazo(c, atrasado, "2026-12-28", 200);
        jdbc.update("update cotacao set prazo_orcamento = date '2026-12-27' where id = ?::uuid", atrasado);
        prazo(c, hoje, "2026-12-28", 200);
        prazo(c, amanha, "2026-12-29", 200);
        prazo(c, longe, "2026-12-30", 200);

        mvc.perform(getCom("/api/avisos", c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].tipo").value("ORCAMENTO_ATRASADO"))
                .andExpect(jsonPath("$[0].solicitante").value("Atrasado"))
                .andExpect(jsonPath("$[0].dia").value("2026-12-27"))
                .andExpect(jsonPath("$[1].tipo").value("ORCAMENTO_A_VENCER"))
                .andExpect(jsonPath("$[1].solicitante").value("Hoje"))
                .andExpect(jsonPath("$[2].solicitante").value("Amanha"))
                .andExpect(jsonPath("$[3].tipo").value("NOVA_SOLICITACAO"))
                .andExpect(jsonPath("$[3].cotacaoId").value(nova))
                .andExpect(jsonPath("$[3].dia").isEmpty());

        mvc.perform(getCom("/api/agenda?de=2026-12-27&ate=2026-12-31", c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orcamentos.length()").value(4))
                .andExpect(jsonPath("$.orcamentos[0].solicitante").value("Atrasado"))
                .andExpect(jsonPath("$.orcamentos[0].cotacaoId").value(atrasado))
                .andExpect(jsonPath("$.orcamentos[3].dia").value("2026-12-30"));

        valor(c, atrasado, 1000);
        acao(c, atrasado, "enviado", 200);
        acao(c, hoje, "recusar", 200);
        mvc.perform(getCom("/api/avisos", c)).andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void acessoEIsolamento() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        Cookie equipe = criarMembro(c, "bia@studio.com", "EQUIPE");
        String id = criar(c, corpo("Maria", "Casa"));
        Cookie outro = outroEscritorio();

        mvc.perform(getCom("/api/cotacoes")).andExpect(status().isUnauthorized());
        mvc.perform(getCom("/api/avisos")).andExpect(status().isUnauthorized());
        mvc.perform(getCom("/api/cotacoes", equipe)).andExpect(status().isForbidden());
        mvc.perform(getCom("/api/cotacoes/" + id, equipe)).andExpect(status().isForbidden());
        mvc.perform(postJson("/api/cotacoes", corpo("X", "Y"), equipe)).andExpect(status().isForbidden());
        mvc.perform(getCom("/api/avisos", equipe))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        mvc.perform(getCom("/api/agenda?de=2020-01-01&ate=2099-01-01", equipe))
                .andExpect(status().isBadRequest());
        mvc.perform(getCom("/api/agenda?de=2026-01-01&ate=2026-01-07", equipe))
                .andExpect(jsonPath("$.orcamentos.length()").value(0));

        mvc.perform(getCom("/api/cotacoes", outro)).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(getCom("/api/cotacoes/" + id, outro))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("cotacao_nao_encontrada"));
        mvc.perform(getCom("/api/cotacoes/nao-e-uuid", c)).andExpect(status().isNotFound());
        acao(outro, id, "recusar", 404);
        prazo(outro, id, "2099-01-01", 404);
        mvc.perform(getCom("/api/avisos", outro)).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(getCom("/api/agenda?de=2026-01-01&ate=2099-01-01", outro)).andExpect(status().isBadRequest());
    }
}
