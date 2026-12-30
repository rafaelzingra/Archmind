package com.archmind.instagram;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.archmind.acesso.AcessoBase;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;

@TestPropertySource(properties = "archmind.estudio-token=segredo-de-teste")
class InstagramSugestaoTest extends AcessoBase {

    private static final String IDEIAS =
            """
            {"resumo": "Três ideias.", "observacao": "Sem números.", "roteiros": [
              {"titulo": "Home office em 60 m²", "formato": "Vídeo de 30 segundos", "motivo": "Mostra a solução.",
               "cenas": [{"quando": "0 a 3 s", "texto": "Abre no cantinho de trabalho."}]},
              {"titulo": "Antes e depois da sala", "formato": "Carrossel", "motivo": "Compara.",
               "cenas": [{"quando": "Slide 1", "texto": "Antes."}, {"quando": "Slide 2", "texto": "Depois."}]},
              {"titulo": "Bastidor da obra", "formato": "Foto", "motivo": "Humaniza.",
               "cenas": [{"quando": "Foto", "texto": "A equipe na obra."}]}]}
            """;

    @BeforeEach
    void relogioFixo() {
        relogio.fixar(Instant.parse("2026-12-30T15:00:00Z"));
        jdbc.update("delete from estudio_sinal");
    }

    private JsonNode corpo(ResultActions r) throws Exception {
        return json.readTree(r.andReturn().getResponse().getContentAsString());
    }

    private UUID escritorioDe(String email) {
        return jdbc.queryForObject("select escritorio_id from usuario where email = ?", UUID.class, email);
    }

    /** Põe um trabalho do agente Instagram direto no banco, sem projeto. */
    private UUID trabalho(String email, String estado, String resultado) {
        UUID id = UUID.randomUUID();
        jdbc.update(
                """
                insert into trabalho_agente (id, escritorio_id, projeto_id, agente, pedido, estado, resultado,
                                             criado_por, criado_em)
                select ?, escritorio_id, null, 'instagram', ?, ?, ?::jsonb, id, now()
                from usuario where email = ?
                """,
                id,
                "Sugerir roteiros para o Instagram: cozinhas pequenas",
                estado,
                resultado,
                email);
        return id;
    }

    private Cookie equipe(Cookie titular) throws Exception {
        return criarMembro(titular, "bia@studio.com", "EQUIPE");
    }

    private ResultActions pedir(Cookie c, Object corpo) throws Exception {
        return mvc.perform(postJson("/api/instagram/sugestoes", corpo, c));
    }

    private ResultActions acao(Cookie c, Object id, String acao, Object corpo) throws Exception {
        return mvc.perform(postJson("/api/instagram/sugestoes/" + id + "/" + acao, corpo, c));
    }

    private ResultActions ponte(String caminho, Object corpo) throws Exception {
        return mvc.perform(postJson("/api/ponte" + caminho, corpo).header("X-Estudio-Token", "segredo-de-teste"));
    }

    private Object resultado(String texto) throws Exception {
        return json.readValue(texto, Map.class);
    }

    private JsonNode assumir() throws Exception {
        return corpo(ponte("/proximo", Map.of()).andExpect(status().isOk()));
    }

    private String projeto(Cookie c, String nome, String cliente) throws Exception {
        return corpo(mvc.perform(postJson(
                        "/api/projetos",
                        Map.of("nome", nome, "prazo", "2027-03-10", "areaM2", 60, "cliente", Map.of("nome", cliente)),
                        c)))
                .get("id")
                .asString();
    }

    @Test
    void pedirCriaUmTrabalhoSemProjetoERecusaOSegundo() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(getCom("/api/instagram", c)).andExpect(jsonPath("$.sugestao").value((Object) null));
        pedir(c, Map.of("assunto", "  cozinhas pequenas "))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("ANDANDO"))
                .andExpect(jsonPath("$.assunto").value("cozinhas pequenas"))
                .andExpect(jsonPath("$.ligado").value(false))
                .andExpect(jsonPath("$.ideias").value((Object) null));
        assertEquals(
                "Sugerir roteiros para o Instagram: cozinhas pequenas",
                jdbc.queryForObject("select pedido from trabalho_agente", String.class));
        assertEquals(null, jdbc.queryForObject("select projeto_id from trabalho_agente", UUID.class));
        pedir(c, Map.of()).andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("sugestao_em_andamento"));
        mvc.perform(getCom("/api/instagram", c)).andExpect(jsonPath("$.sugestao.estado").value("ANDANDO"));
    }

    @Test
    void assuntoLongoEhRecusadoESemAssuntoVale() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        pedir(c, Map.of("assunto", "a".repeat(301)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.assunto").value("Escreva até 300 caracteres"));
        pedir(c, Map.of("assunto", "a".repeat(300))).andExpect(status().isCreated());
        jdbc.update("delete from trabalho_agente");
        pedir(c, Map.of()).andExpect(status().isCreated()).andExpect(jsonPath("$.assunto").value((Object) null));
    }

    @Test
    void falhaLiberaOPedidoDeNovo() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        pedir(c, Map.of()).andExpect(status().isCreated());
        JsonNode t = assumir();
        ponte("/trabalhos/" + t.get("id").asString() + "/falha", Map.of("vez", t.get("vez").asString(), "erro", "Deu ruim"))
                .andExpect(status().isNoContent());
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.sugestao.estado").value("FALHOU"))
                .andExpect(jsonPath("$.sugestao.erro").value("Deu ruim"));
        relogio.fixar(Instant.parse("2026-12-30T15:05:00Z"));
        pedir(c, Map.of()).andExpect(status().isCreated());
        mvc.perform(getCom("/api/instagram", c)).andExpect(jsonPath("$.sugestao.estado").value("ANDANDO"));
    }

    @Test
    void falhaAntigaNaoVoltaDepoisDeAprovarOPedidoSeguinte() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        UUID falhou = trabalho("ana@studio.com", "FALHOU", null);
        jdbc.update("update trabalho_agente set criado_em = now() - interval '1 hour' where id = ?", falhou);
        UUID novo = pronto("ana@studio.com");
        acao(c, novo, "aprovar", Map.of("ideias", List.of(1))).andExpect(status().isOk());
        mvc.perform(getCom("/api/instagram", c)).andExpect(jsonPath("$.sugestao").value((Object) null));
    }

    @Test
    void doisPedidosJuntosCriamUmSo() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        CountDownLatch largada = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            List<Future<Integer>> f = List.of(
                    pool.submit(() -> {
                        largada.await();
                        return pedir(c, Map.of()).andReturn().getResponse().getStatus();
                    }),
                    pool.submit(() -> {
                        largada.await();
                        return pedir(c, Map.of()).andReturn().getResponse().getStatus();
                    }));
            largada.countDown();
            List<Integer> status = List.of(f.get(0).get(), f.get(1).get());
            assertTrue(status.contains(201) && status.contains(409), status.toString());
        } finally {
            pool.shutdownNow();
        }
        assertEquals(1, jdbc.queryForObject("select count(*) from trabalho_agente", Integer.class));
    }

    @Test
    void ponteEntregaOEscritorioSemNomesEOResultadoEhConferido() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c, "Casa Vitória", "Maria Souza");
        jdbc.update(
                """
                insert into trabalho_agente (id, escritorio_id, projeto_id, agente, pedido, estado, resultado,
                                             criado_por, criado_em)
                select gen_random_uuid(), escritorio_id, ?::uuid, 'arquitetura', 'x', 'APROVADO',
                       '{"resumo": "Casa Vitória para Maria Souza com home office", "observacao": "Pé direito alto", "desenho": "SEGREDO"}'::jsonb,
                       id, now() from usuario where email = 'ana@studio.com'
                """,
                p);
        mvc.perform(postJson("/api/instagram/roteiros", Map.of("titulo", "Já tenho", "formato", "Foto", "cenas", List.of(Map.of("quando", "0s", "texto", "x"))), c));
        pedir(c, Map.of("assunto", "home office")).andExpect(status().isCreated());
        JsonNode t = assumir();
        assertEquals("instagram", t.get("agente").asString());
        assertTrue(t.get("projeto").isNull());
        assertEquals(0, t.get("arquivos").size());
        assertEquals(0, t.get("entregas").size());
        JsonNode e = t.get("escritorio");
        assertEquals("Projeto A", e.get("projetos").get(0).get("rotulo").asString());
        String entrega = e.get("projetos").get(0).get("entregas").get(0).toString();
        assertTrue(!entrega.contains("Vitória") && !entrega.contains("Maria") && !entrega.contains("SEGREDO"), entrega);
        assertTrue(entrega.contains("home office"));
        assertEquals("Já tenho", e.get("instagram").get("roteiros").get(0).get("titulo").asString());
        assertTrue(e.get("proibidos").toString().contains("Casa Vitória"));
        assertTrue(e.get("proibidos").toString().contains("Maria Souza"));
        String vez = t.get("vez").asString();
        String id = t.get("id").asString();

        // Nome de cliente, sem diferenciar acento nem maiúscula
        String vazado = IDEIAS.replace("Abre no cantinho", "Na casa vitoria, abre no cantinho");
        ponte("/trabalhos/" + id + "/resultado", Map.of("vez", vez, "resultado", resultado(vazado)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.campos.roteiros").exists());
        // Sem números e sem observação
        ponte("/trabalhos/" + id + "/resultado", Map.of("vez", vez, "resultado", resultado(IDEIAS.replace("\"observacao\": \"Sem números.\", ", ""))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.campos.observacao").exists());
        // Duas e quatro ideias, texto grande, valor em reais
        List<Object> lista = new java.util.ArrayList<>((List<?>) ((Map<?, ?>) resultado(IDEIAS)).get("roteiros"));
        List<Object> quatro = new java.util.ArrayList<>(lista);
        quatro.add(lista.get(0));
        for (List<Object> ruim : List.of(lista.subList(0, 2), quatro)) {
            ponte("/trabalhos/" + id + "/resultado", Map.of("vez", vez, "resultado", Map.of("resumo", "x", "observacao", "y", "roteiros", ruim)))
                    .andExpect(status().isUnprocessableEntity());
        }
        ponte("/trabalhos/" + id + "/resultado", Map.of("vez", vez, "resultado", resultado(IDEIAS.replace("Mostra a solução.", "a".repeat(501)))))
                .andExpect(status().isUnprocessableEntity());
        ponte("/trabalhos/" + id + "/resultado", Map.of("vez", vez, "resultado", resultado(IDEIAS.replace("Compara.", "Custa R$ 500")))).andExpect(status().isUnprocessableEntity());
        ponte("/trabalhos/" + id + "/resultado", Map.of("vez", vez, "resultado", resultado(IDEIAS)))
                .andExpect(status().isNoContent());

        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.sugestao.estado").value("PRONTO"))
                .andExpect(jsonPath("$.sugestao.ideias.length()").value(3))
                .andExpect(jsonPath("$.sugestao.ideias[1].n").value(2))
                .andExpect(jsonPath("$.sugestao.ideias[1].cenas[1].texto").value("Depois."));
    }

    @Test
    void outroAgenteDescartaOCampoRoteiros() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c, "Casa", "Maria");
        mvc.perform(postJson("/api/estudio/trabalhos", Map.of("agente", "arquitetura", "projetoId", p, "pedido", "Estudo"), c))
                .andExpect(status().isCreated());
        JsonNode t = assumir();
        ponte("/trabalhos/" + t.get("id").asString() + "/resultado",
                        Map.of("vez", t.get("vez").asString(), "resultado", Map.of("resumo", "ok", "roteiros", List.of("x"))))
                .andExpect(status().isNoContent());
        assertEquals(
                false,
                jdbc.queryForObject("select resultado ? 'roteiros' from trabalho_agente", Boolean.class));
    }

    private UUID pronto(String email) {
        return trabalho(email, "PRONTO", IDEIAS);
    }

    @Test
    void aprovarCriaOsRoteirosUmaVezSo() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        UUID id = pronto("ana@studio.com");
        acao(c, id, "aprovar", Map.of("ideias", List.of())).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.ideias").value("Marque ao menos uma ideia"));
        acao(c, id, "aprovar", Map.of("ideias", List.of(4))).andExpect(status().isBadRequest());
        acao(c, id, "aprovar", Map.of("ideias", List.of(1, 1))).andExpect(status().isBadRequest());
        acao(c, id, "aprovar", Map.of("ideias", List.of(1, 2, 3, 3))).andExpect(status().isBadRequest());
        acao(c, id, "aprovar", Map.of("ideias", List.of(3, 1)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roteiros.length()").value(2))
                .andExpect(jsonPath("$.roteiros[0].titulo").value("Home office em 60 m²"))
                .andExpect(jsonPath("$.roteiros[0].fonte").value("AGENTE"));
        acao(c, id, "aprovar", Map.of("ideias", List.of(1))).andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("estado_mudou"));
        assertEquals(2, jdbc.queryForObject("select count(*) from instagram_roteiro where fonte = 'AGENTE'", Integer.class));
        assertEquals(2, jdbc.queryForObject("select count(*) from instagram_cena where fonte = 'AGENTE'", Integer.class));
        assertEquals(0, jdbc.queryForObject("select count(*) from tarefa", Integer.class));
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.sugestao").value((Object) null))
                .andExpect(jsonPath("$.roteiros.length()").value(2))
                .andExpect(jsonPath("$.roteiros[0].titulo").value("Home office em 60 m²"));
        String rid = jdbc.queryForObject("select id::text from instagram_roteiro limit 1", String.class);
        mvc.perform(postJson("/api/instagram/roteiros/" + rid + "/tarefa", Map.of(), c)).andExpect(status().isCreated());
        pedir(c, Map.of()).andExpect(status().isCreated());
    }

    @Test
    void aprovarSoEmPronto() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        UUID id = trabalho("ana@studio.com", "ANDANDO", null);
        acao(c, id, "aprovar", Map.of("ideias", List.of(1))).andExpect(status().isConflict());
        acao(c, id, "devolver", Map.of("comentario", "x")).andExpect(status().isConflict());
    }

    @Test
    void devolverRefazOTrabalhoComOComentario() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        UUID id = pronto("ana@studio.com");
        acao(c, id, "devolver", Map.of("comentario", "  ")).andExpect(status().isBadRequest());
        acao(c, id, "devolver", Map.of("comentario", "x".repeat(4001))).andExpect(status().isBadRequest());
        acao(c, id, "devolver", Map.of("comentario", "Menos técnico"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("DEVOLVIDO"))
                .andExpect(jsonPath("$.rodada").value(2))
                .andExpect(jsonPath("$.ideias").value((Object) null));
        JsonNode t = assumir();
        assertEquals("Menos técnico", t.get("comentario").asString());
        assertEquals(3, t.get("anterior").get("roteiros").size());
        acao(c, id, "devolver", Map.of("comentario", "de novo")).andExpect(status().isConflict());
    }

    @Test
    void equipeTem403EOutroEscritorioTem404() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        Cookie e = equipe(c);
        UUID id = pronto("ana@studio.com");
        pedir(e, Map.of()).andExpect(status().isForbidden());
        acao(e, id, "aprovar", Map.of("ideias", List.of(1))).andExpect(status().isForbidden());
        acao(e, id, "devolver", Map.of("comentario", "x")).andExpect(status().isForbidden());
        mvc.perform(get("/api/instagram").cookie(e)).andExpect(status().isForbidden());

        jdbc.update("insert into escritorio (id, nome, criado_em) values (gen_random_uuid(), 'Outro', now())");
        jdbc.update(
                """
                insert into usuario (id, escritorio_id, nome, email, senha_hash, papel, criado_em)
                select gen_random_uuid(), id, 'Ze', 'ze@outro.com', 'x', 'TITULAR', now() from escritorio where nome = 'Outro'
                """);
        Cookie z = cookieParaUsuario(jdbc.queryForObject("select id::text from usuario where email = 'ze@outro.com'", String.class));
        acao(z, id, "aprovar", Map.of("ideias", List.of(1))).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("sugestao_nao_encontrada"));
        acao(z, id, "devolver", Map.of("comentario", "x")).andExpect(status().isNotFound());
        acao(z, "nao-e-uuid", "devolver", Map.of("comentario", "x")).andExpect(status().isNotFound());
        mvc.perform(getCom("/api/instagram", z)).andExpect(jsonPath("$.sugestao").value((Object) null));
    }

    @Test
    void estudioListaOTrabalhoSemProjetoEEscondeDaEquipe() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        Cookie e = equipe(c);
        UUID id = trabalho("ana@studio.com", "PRONTO", IDEIAS);
        jdbc.update("update trabalho_agente set comentario = 'segredo' where id = ?", id);

        mvc.perform(getCom("/api/estudio", c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.trabalhos[0].projeto").value((Object) null))
                .andExpect(jsonPath("$.trabalhos[0].titulo").value("Sugerir roteiros para o Instagram: cozinhas pequenas"))
                .andExpect(jsonPath("$.trabalhos[0].temResultado").value(true))
                .andExpect(jsonPath("$.sugestoes.instagram").doesNotExist());
        mvc.perform(getCom("/api/estudio/trabalhos/" + id, c))
                .andExpect(jsonPath("$.resultado.roteiros.length()").value(3))
                .andExpect(jsonPath("$.comentario").value("segredo"));

        mvc.perform(getCom("/api/estudio", e))
                .andExpect(jsonPath("$.trabalhos[0].titulo").value("Sugestão de roteiros para o Instagram"))
                .andExpect(jsonPath("$.trabalhos[0].estado").value("PRONTO"))
                .andExpect(jsonPath("$.trabalhos[0].temResultado").value(false));
        String aberto = corpo(mvc.perform(getCom("/api/estudio/trabalhos/" + id, e))).toString();
        assertTrue(!aberto.contains("cozinhas") && !aberto.contains("segredo") && !aberto.contains("Home office"), aberto);
        mvc.perform(getCom("/api/estudio/trabalhos/" + id, e))
                .andExpect(jsonPath("$.resultado").value((Object) null))
                .andExpect(jsonPath("$.comentario").value((Object) null))
                .andExpect(jsonPath("$.decisoes").isEmpty());
    }

    @Test
    void estudioNaoDecideTrabalhoDoInstagramNemOPede() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        UUID id = trabalho("ana@studio.com", "PRONTO", IDEIAS);
        UUID falhou = trabalho("ana@studio.com", "FALHOU", null);
        for (String acao : List.of("aprovar", "devolver", "decisao")) {
            mvc.perform(postJson("/api/estudio/trabalhos/" + id + "/" + acao, Map.of("comentario", "x"), c))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.erro").value("use_instagram"));
        }
        mvc.perform(postJson("/api/estudio/trabalhos/" + falhou + "/tentar", Map.of(), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("use_instagram"));
        assertEquals("FALHOU", jdbc.queryForObject("select estado from trabalho_agente where id = ?", String.class, falhou));

        String projeto = corpo(mvc.perform(postJson(
                        "/api/projetos",
                        Map.of("nome", "Casa", "prazo", "2027-03-10", "areaM2", 100, "cliente", Map.of("nome", "Maria")),
                        c)))
                .get("id")
                .asString();
        mvc.perform(postJson(
                        "/api/estudio/trabalhos",
                        Map.of("agente", "instagram", "projetoId", projeto, "pedido", "x"),
                        c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.agente").exists());
    }

    @Test
    void indiceGarantiaUmPedidoAbertoPorEscritorio() throws Exception {
        criarContaTitular("ana@studio.com");
        trabalho("ana@studio.com", "ANDANDO", null);
        trabalho("ana@studio.com", "FALHOU", null);
        trabalho("ana@studio.com", "APROVADO", IDEIAS);
        org.junit.jupiter.api.Assertions.assertThrows(
                org.springframework.dao.DuplicateKeyException.class, () -> trabalho("ana@studio.com", "PRONTO", IDEIAS));
    }
}
