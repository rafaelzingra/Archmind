package com.archmind.estudio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.archmind.acesso.AcessoBase;
import jakarta.servlet.http.Cookie;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;

/** Feature 038: parar o agente e excluir o trabalho. */
@TestPropertySource(properties = "archmind.estudio-token=segredo-de-teste")
class PararEExcluirTest extends AcessoBase {

    private static final byte[] PDF = "%PDF-1.4\n%caderno\n".getBytes(java.nio.charset.StandardCharsets.ISO_8859_1);

    private static final Map<String, Object> COM_CADERNO = Map.of(
            "resumo", "Caderno pronto.",
            "caderno", Map.of("paginas", 1, "pranchas", List.of(Map.of("tipo", "capa", "titulo", "Capa")), "total", "R$ 10"));

    @Autowired
    private EntregaEmArquivo entregaEmArquivo;

    @Autowired
    private com.archmind.arquivos.ArmazenamentoFalso armazenamento;

    @BeforeEach
    void semSinal() {
        jdbc.update("delete from estudio_sinal");
    }

    private JsonNode corpo(ResultActions r) throws Exception {
        return json.readTree(r.andReturn().getResponse().getContentAsString());
    }

    private String projeto(Cookie c, String nome) throws Exception {
        return corpo(mvc.perform(postJson(
                        "/api/projetos",
                        Map.of("nome", nome, "prazo", "2027-03-10", "areaM2", 100, "cliente", Map.of("nome", "Maria")),
                        c)))
                .get("id")
                .asString();
    }

    private String pedir(Cookie c, String projeto, String agente) throws Exception {
        return corpo(mvc.perform(postJson(
                                "/api/estudio/trabalhos",
                                Map.of("agente", agente, "projetoId", projeto, "pedido", "Conferir as pranchas"),
                                c))
                        .andExpect(status().isCreated()))
                .get("id")
                .asString();
    }

    private ResultActions ponte(String caminho, Object corpo) throws Exception {
        return mvc.perform(postJson("/api/ponte" + caminho, corpo).header("X-Estudio-Token", "segredo-de-teste"));
    }

    private JsonNode assumir() throws Exception {
        return corpo(ponte("/proximo", Map.of()).andExpect(status().isOk()));
    }

    private ResultActions caderno(String id, String vez) throws Exception {
        return mvc.perform(post("/api/ponte/trabalhos/" + id + "/caderno")
                .param("vez", vez)
                .header("X-Estudio-Token", "segredo-de-teste")
                .contentType("application/pdf")
                .content(PDF));
    }

    private ResultActions acao(Cookie c, String id, String acao) throws Exception {
        return mvc.perform(postJson("/api/estudio/trabalhos/" + id + "/" + acao, Map.of(), c));
    }

    private ResultActions excluir(Cookie c, String id, boolean parar) throws Exception {
        return mvc.perform(deleteCom("/api/estudio/trabalhos/" + id + (parar ? "?parar=1" : ""), c));
    }

    private String estado(String id) {
        return jdbc.queryForObject("select estado from trabalho_agente where id = ?::uuid", String.class, id);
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

    private void entregar(JsonNode t, Map<String, Object> resultado) throws Exception {
        ponte(
                        "/trabalhos/" + t.get("id").asString() + "/resultado",
                        Map.of("vez", t.get("vez").asString(), "resultado", resultado))
                .andExpect(status().isNoContent());
    }

    @Test
    void pararMantemOQueExisteEOEnvioDepoisDeParar409() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = pedir(c, projeto(c, "Casa"), "arquitetura");
        JsonNode t = assumir();
        String vez = t.get("vez").asString();
        ponte("/trabalhos/" + id + "/passo", Map.of("vez", vez, "passo", "Lendo")).andExpect(status().isNoContent());

        acao(c, id, "parar")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("PARADO"))
                .andExpect(jsonPath("$.passo").value((Object) null));
        acao(c, id, "parar").andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("estado_mudou"));

        // Tudo que o agente manda com a vez antiga é recusado, e o programa não assume o parado
        ponte("/trabalhos/" + id + "/passo", Map.of("vez", vez, "passo", "x")).andExpect(status().isConflict());
        ponte("/trabalhos/" + id + "/resultado", Map.of("vez", vez, "resultado", Map.of("resumo", "x")))
                .andExpect(status().isConflict());
        ponte("/trabalhos/" + id + "/falha", Map.of("vez", vez, "erro", "x")).andExpect(status().isConflict());
        ponte("/proximo", Map.of()).andExpect(status().isNoContent());
        assertEquals("PARADO", estado(id));

        acao(c, id, "tentar").andExpect(status().isOk()).andExpect(jsonPath("$.estado").value("ANDANDO"));
        assumir();
    }

    @Test
    void pararRodadaRefeitaMantemRodadaAnteriorECadernoEOEnvioTardioNaoDeixaArquivo() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        int inicio = armazenamento.objetos.size();
        String id = pedir(c, projeto(c, "Casa"), "projeto-executivo");
        JsonNode t = assumir();
        caderno(id, t.get("vez").asString()).andExpect(status().isNoContent());
        entregar(t, COM_CADERNO);
        String rodada1 = jdbc.queryForObject("select caderno_chave from trabalho_agente where id = ?::uuid", String.class, id);
        acao(c, id, "devolver").andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/estudio/trabalhos/" + id + "/devolver", Map.of("comentario", "Mais uma"), c))
                .andExpect(status().isOk());

        JsonNode r2 = assumir();
        String vez = r2.get("vez").asString();
        caderno(id, vez).andExpect(status().isNoContent());
        String pendente =
                jdbc.queryForObject("select caderno_pendente_chave from trabalho_agente where id = ?::uuid", String.class, id);
        assertTrue(armazenamento.objetos.containsKey(pendente));

        acao(c, id, "parar")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("PARADO"))
                .andExpect(jsonPath("$.rodada").value(2))
                .andExpect(jsonPath("$.comentario").value("Mais uma"))
                .andExpect(jsonPath("$.resultado.resumo").value("Caderno pronto."));
        assertTrue(!armazenamento.objetos.containsKey(pendente), "o que a rodada parada fez pela metade é descartado");
        assertTrue(armazenamento.objetos.containsKey(rodada1), "o caderno da rodada anterior fica");
        int antes = armazenamento.objetos.size();

        // PDF e resultado que chegam depois de parar
        caderno(id, vez).andExpect(status().isConflict());
        ponte("/trabalhos/" + id + "/resultado", Map.of("vez", vez, "resultado", COM_CADERNO))
                .andExpect(status().isConflict());
        assertEquals(antes, armazenamento.objetos.size());

        acao(c, id, "tentar").andExpect(status().isOk()).andExpect(jsonPath("$.estado").value("DEVOLVIDO"));

        // Excluir apaga o caderno e nada chega depois
        JsonNode r3 = assumir();
        excluir(c, id, true).andExpect(status().isNoContent());
        assertTrue(!armazenamento.objetos.containsKey(rodada1));
        caderno(id, r3.get("vez").asString()).andExpect(status().isConflict());
        assertEquals(inicio, armazenamento.objetos.size());
    }

    @Test
    void pararSoValeParaOQueEstaAndando() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = pedir(c, projeto(c, "Casa"), "arquitetura");
        entregar(assumir(), Map.of("resumo", "x"));
        acao(c, id, "parar").andExpect(status().isConflict());
        acao(c, UUID.randomUUID().toString(), "parar").andExpect(status().isNotFound());
        acao(outroEscritorio(), id, "parar").andExpect(status().isNotFound()).andExpect(jsonPath("$.erro").value("trabalho_nao_encontrado"));
    }

    @Test
    void excluirDeCadaEstado() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c, "Casa");
        String andando = pedir(c, p, "arquitetura");
        excluir(c, andando, false).andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("em_andamento"));
        excluir(outroEscritorio(), andando, true).andExpect(status().isNotFound());
        excluir(c, andando, true).andExpect(status().isNoContent());
        excluir(c, andando, true).andExpect(status().isNotFound());

        String pronto = pedir(c, p, "arquitetura");
        entregar(assumir(), Map.of("resumo", "x"));
        String falhou = pedir(c, p, "design-3d");
        JsonNode t = assumir();
        ponte("/trabalhos/" + falhou + "/falha", Map.of("vez", t.get("vez").asString(), "erro", "x")).andExpect(status().isNoContent());
        String parado = pedir(c, p, "projeto-executivo");
        acao(c, parado, "parar").andExpect(status().isOk());
        jdbc.update("insert into tarefa (id, escritorio_id, projeto_id, titulo, dia, criado_em) select gen_random_uuid(), escritorio_id, id, 'T', current_date, now() from projeto");

        excluir(c, pronto, false).andExpect(status().isNoContent());
        excluir(c, falhou, false).andExpect(status().isNoContent());
        excluir(c, parado, false).andExpect(status().isNoContent());
        mvc.perform(getCom("/api/estudio", c)).andExpect(jsonPath("$.trabalhos.length()").value(0));
        mvc.perform(getCom("/api/estudio/trabalhos/" + pronto, c)).andExpect(status().isNotFound());
        assertEquals(1, jdbc.queryForObject("select count(*) from tarefa", Integer.class));
    }

    @Test
    void excluirTrabalhoAprovadoDeixaOPdfEmArquivos() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c, "Casa");
        String id = pedir(c, p, "arquitetura");
        entregar(assumir(), Map.of("resumo", "Pronto"));
        mvc.perform(postJson("/api/estudio/trabalhos/" + id + "/aprovar", Map.of("seguir", false), c))
                .andExpect(status().isOk());
        assertEquals(
                "arquitetura",
                jdbc.queryForObject("select entrega_agente from arquivo_versao", String.class),
                "toda entrega nova leva a marca do agente");

        excluir(c, id, false).andExpect(status().isNoContent());
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos", c))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].versoes[0].agente").value("arquitetura"));
        entregaEmArquivo.completar();
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos", c)).andExpect(jsonPath("$[0].versaoAtual").value(1));

        // O PDF da entrega não vai ao agente como arquivo do projeto
        pedir(c, p, "design-3d");
        assertEquals(0, assumir().get("arquivos").size());
    }

    @Test
    void instagramSoOTitularParaEExclui() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        Cookie e = criarMembro(c, "bia@studio.com", "EQUIPE");
        UUID id = UUID.randomUUID();
        jdbc.update(
                """
                insert into trabalho_agente (id, escritorio_id, projeto_id, agente, pedido, estado, passo, criado_por, criado_em)
                select ?, escritorio_id, null, 'instagram', 'Sugestão', 'ANDANDO', 'Pensando', id, now()
                from usuario where email = 'ana@studio.com'
                """,
                id);
        for (String estado : List.of("ANDANDO", "PRONTO")) {
            jdbc.update("update trabalho_agente set estado = ?", estado);
            acao(e, id.toString(), "parar").andExpect(status().isForbidden()).andExpect(jsonPath("$.erro").value("sem_permissao"));
            excluir(e, id.toString(), true).andExpect(status().isForbidden()).andExpect(jsonPath("$.erro").value("sem_permissao"));
        }
        acao(outroEscritorio(), id.toString(), "parar").andExpect(status().isNotFound());

        jdbc.update("update trabalho_agente set estado = 'ANDANDO'");
        acao(c, id.toString(), "parar").andExpect(status().isOk()).andExpect(jsonPath("$.estado").value("PARADO"));
        // Parado, o pedido deixa de ocupar o lugar do pedido único
        jdbc.update(
                """
                insert into trabalho_agente (id, escritorio_id, projeto_id, agente, pedido, passo, criado_por, criado_em)
                select gen_random_uuid(), escritorio_id, null, 'instagram', 'Outro', 'x', id, now()
                from usuario where email = 'ana@studio.com'
                """);
        excluir(c, id.toString(), false).andExpect(status().isNoContent());
        acao(c, id.toString(), "tentar").andExpect(status().isNotFound());
    }

    @Test
    void projetoArquivadoRecusa() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c, "Casa");
        String id = pedir(c, p, "arquitetura");
        jdbc.update("update projeto set arquivado_em = now()");
        acao(c, id, "parar").andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("projeto_arquivado"));
        excluir(c, id, true).andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("projeto_arquivado"));
    }
}
