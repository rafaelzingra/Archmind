package com.archmind.estudio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.archmind.acesso.AcessoBase;
import jakarta.servlet.http.Cookie;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;

@TestPropertySource(properties = "archmind.estudio-token=segredo-de-teste")
class EstudioTest extends AcessoBase {

    private static final Map<String, Object> REVISAO = Map.of(
            "resumo", "Li 1 prancha.",
            "achados",
                    List.of(
                            Map.of("n", 1, "titulo", "Janela sem peitoril", "texto", "Prancha 04.", "pagina", 1),
                            Map.of("n", 2, "titulo", "Porta com duas medidas", "texto", "Prancha 04.", "pagina", 1)));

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
                                Map.of("agente", agente, "projetoId", projeto, "pedido", " Conferir as pranchas "),
                                c))
                        .andExpect(status().isCreated())
                        .andExpect(jsonPath("$.estado").value("ANDANDO"))
                        .andExpect(jsonPath("$.titulo").value("Conferir as pranchas")))
                .get("id")
                .asString();
    }

    private ResultActions ponte(String caminho, Object corpo) throws Exception {
        return mvc.perform(
                postJson("/api/ponte" + caminho, corpo).header("X-Estudio-Token", "segredo-de-teste"));
    }

    private JsonNode assumir() throws Exception {
        return corpo(ponte("/proximo", Map.of()).andExpect(status().isOk()));
    }

    private void entregar(Map<String, Object> resultado) throws Exception {
        assumirEEntregar(resultado);
    }

    private JsonNode assumirEEntregar(Map<String, Object> resultado) throws Exception {
        JsonNode t = assumir();
        ponte(
                        "/trabalhos/" + t.get("id").asString() + "/resultado",
                        Map.of("vez", t.get("vez").asString(), "resultado", resultado))
                .andExpect(status().isNoContent());
        return t;
    }

    private ResultActions acao(Cookie c, String id, String acao, Object corpo) throws Exception {
        return mvc.perform(postJson("/api/estudio/trabalhos/" + id + "/" + acao, corpo, c));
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
    void doPedidoAAprovacaoComDevolucao() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = pedir(c, projeto(c, "Casa"), "design-3d");
        mvc.perform(getCom("/api/estudio", c)).andExpect(jsonPath("$.ligado").value(false));

        JsonNode t = assumir();
        assertEquals("design-3d", t.get("agente").asString());
        assertEquals("Casa", t.get("projeto").get("nome").asString());
        String vez = t.get("vez").asString();
        ponte("/proximo", Map.of()).andExpect(status().isNoContent());
        ponte("/trabalhos/" + id + "/passo", Map.of("vez", vez, "passo", "Lendo planta.pdf"))
                .andExpect(status().isNoContent());
        mvc.perform(getCom("/api/estudio", c))
                .andExpect(jsonPath("$.ligado").value(true))
                .andExpect(jsonPath("$.trabalhos[0].passo").value("Lendo planta.pdf"));
        acao(c, id, "aprovar", Map.of()).andExpect(status().isConflict());

        ponte("/trabalhos/" + id + "/resultado", Map.of("vez", vez, "resultado", Map.of("resumo", "Nove peças.")))
                .andExpect(status().isNoContent());
        mvc.perform(getCom("/api/estudio/trabalhos/" + id, c))
                .andExpect(jsonPath("$.estado").value("PRONTO"))
                .andExpect(jsonPath("$.resultado.resumo").value("Nove peças."));

        acao(c, id, "devolver", Map.of("comentario", "  ")).andExpect(status().isBadRequest());
        acao(c, id, "devolver", Map.of("comentario", "Vão maior para a TV"))
                .andExpect(jsonPath("$.estado").value("DEVOLVIDO"))
                .andExpect(jsonPath("$.rodada").value(2));
        JsonNode de2 = assumir();
        assertEquals("Vão maior para a TV", de2.get("comentario").asString());
        assertEquals("Nove peças.", de2.get("anterior").get("resumo").asString());
        // A vez antiga não vale mais
        ponte("/trabalhos/" + id + "/resultado", Map.of("vez", vez, "resultado", Map.of("resumo", "Velho")))
                .andExpect(status().isConflict());
        ponte(
                        "/trabalhos/" + id + "/resultado",
                        Map.of("vez", de2.get("vez").asString(), "resultado", Map.of("resumo", "Dez peças.")))
                .andExpect(status().isNoContent());
        acao(c, id, "aprovar", Map.of()).andExpect(jsonPath("$.estado").value("APROVADO"));
        acao(c, id, "aprovar", Map.of()).andExpect(status().isConflict());
    }

    @Test
    void aprovarChamaOProximoAgenteAteOExecutivo() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = pedir(c, projeto(c, "Casa"), "arquitetura");
        entregar(Map.of("resumo", "Três alternativas."));
        mvc.perform(getCom("/api/estudio/trabalhos/" + id, c))
                .andExpect(jsonPath("$.proximo.agente").value("design-3d"))
                .andExpect(jsonPath("$.proximo.jaPedido").value(false));
        acao(c, id, "aprovar", Map.of("seguir", true, "comentario", " Use a alternativa B "))
                .andExpect(jsonPath("$.comecou").value("design-3d"))
                .andExpect(jsonPath("$.proximo").doesNotExist());
        acao(c, id, "aprovar", Map.of()).andExpect(status().isConflict());

        JsonNode volume = assumir();
        assertEquals("design-3d", volume.get("agente").asString());
        assertEquals("Casa", volume.get("projeto").get("nome").asString());
        String pedido = volume.get("pedido").asString();
        assertTrue(pedido.contains("\"Conferir as pranchas\""), pedido);
        assertTrue(pedido.endsWith("Comentário dela ao aprovar: Use a alternativa B"), pedido);
        mvc.perform(getCom("/api/estudio", c))
                .andExpect(jsonPath("$.trabalhos[?(@.agente == 'design-3d')].titulo")
                        .value("3D do ambiente a partir da arquitetura aprovada"));
        String id3d = volume.get("id").asString();
        ponte(
                        "/trabalhos/" + id3d + "/resultado",
                        Map.of("vez", volume.get("vez").asString(), "resultado", Map.of("resumo", "Volume.")))
                .andExpect(status().isNoContent());
        // Sem corpo, vale o padrão
        mvc.perform(post("/api/estudio/trabalhos/" + id3d + "/aprovar").cookie(c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.comecou").value("projeto-executivo"));

        JsonNode executivo = assumir();
        assertEquals("projeto-executivo", executivo.get("agente").asString());
        String idExecutivo = executivo.get("id").asString();
        ponte(
                        "/trabalhos/" + idExecutivo + "/resultado",
                        Map.of("vez", executivo.get("vez").asString(), "resultado", Map.of("resumo", "Pranchas.")))
                .andExpect(status().isNoContent());
        acao(c, idExecutivo, "aprovar", Map.of("seguir", true)).andExpect(jsonPath("$.comecou").isEmpty());
        mvc.perform(getCom("/api/estudio", c)).andExpect(jsonPath("$.trabalhos.length()").value(3));
    }

    @Test
    void naoRepeteOProximoQueElaJaChamouNemComecaSeElaNaoQuiser() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String casa = projeto(c, "Casa");
        String id = pedir(c, casa, "arquitetura");
        entregar(Map.of("resumo", "Pronto"));
        jdbc.update("update trabalho_agente set criado_em = criado_em - interval '1 minute'");
        pedir(c, casa, "design-3d");
        mvc.perform(getCom("/api/estudio/trabalhos/" + id, c))
                .andExpect(jsonPath("$.proximo.jaPedido").value(true));
        acao(c, id, "aprovar", Map.of())
                .andExpect(jsonPath("$.estado").value("APROVADO"))
                .andExpect(jsonPath("$.comecou").isEmpty());
        entregar(Map.of("resumo", "Volume"));

        // Outro projeto: o pedido da Casa não conta, e ela pode aprovar sem seguir
        String outro = pedir(c, projeto(c, "Loja"), "arquitetura");
        entregar(Map.of("resumo", "Pronto"));
        mvc.perform(getCom("/api/estudio/trabalhos/" + outro, c))
                .andExpect(jsonPath("$.proximo.jaPedido").value(false));
        acao(c, outro, "aprovar", Map.of("seguir", false)).andExpect(jsonPath("$.comecou").isEmpty());
        mvc.perform(getCom("/api/estudio", c)).andExpect(jsonPath("$.trabalhos.length()").value(3));
    }

    @Test
    void revisaoExigeTodasAsDecisoesEAsCorrecoesViramTarefas() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = pedir(c, projeto(c, "Casa"), "revisao-de-executivos");
        entregar(REVISAO);
        acao(c, id, "decisao", Map.of("achado", 1, "decisao", "CORRIGIR"))
                .andExpect(jsonPath("$.decisoes['1']").value("CORRIGIR"));
        acao(c, id, "aprovar", Map.of())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("faltam_decisoes"));
        acao(c, id, "decisao", Map.of("achado", 9, "decisao", "CORRIGIR")).andExpect(status().isBadRequest());
        acao(c, id, "decisao", Map.of("achado", 2, "decisao", "OUTRA")).andExpect(status().isBadRequest());
        acao(c, id, "decisao", Map.of("achado", 1)).andExpect(jsonPath("$.decisoes['1']").doesNotExist());
        acao(c, id, "decisao", Map.of("achado", 1, "decisao", "CORRIGIR"));
        acao(c, id, "decisao", Map.of("achado", 2, "decisao", "NAO_PROCEDE"));
        acao(c, id, "aprovar", Map.of()).andExpect(status().isOk());
        mvc.perform(getCom("/api/tarefas", c))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].titulo").value("Corrigir: janela sem peitoril"))
                .andExpect(jsonPath("$[0].projeto.nome").value("Casa"));
    }

    @Test
    void falhaPodeSerTentadaDeNovoETrabalhoAbandonadoVoltaParaAFila() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = pedir(c, projeto(c, "Casa"), "arquitetura");
        JsonNode t = assumir();
        ponte("/trabalhos/" + id + "/falha", Map.of("vez", t.get("vez").asString(), "erro", "Claude desconectado"))
                .andExpect(status().isNoContent());
        mvc.perform(getCom("/api/estudio", c))
                .andExpect(jsonPath("$.trabalhos[0].estado").value("FALHOU"))
                .andExpect(jsonPath("$.trabalhos[0].erro").value("Claude desconectado"));
        acao(c, id, "tentar", Map.of()).andExpect(jsonPath("$.estado").value("ANDANDO"));
        assumir();
        ponte("/proximo", Map.of()).andExpect(status().isNoContent());
        jdbc.update("update trabalho_agente set visto_em = visto_em - interval '3 minutes'");
        assertEquals(id, assumir().get("id").asString());
    }

    @Test
    void sugereOAgenteDaEtapaAteEleTrabalharNoProjeto() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c, "Casa");
        mvc.perform(getCom("/api/estudio", c))
                .andExpect(jsonPath("$.sugestoes.arquitetura.projeto").value("Casa"))
                .andExpect(jsonPath("$.sugestoes['revisao-de-executivos']").doesNotExist());
        pedir(c, p, "arquitetura");
        jdbc.update("update projeto set etapa = 'EXECUTIVO'");
        mvc.perform(getCom("/api/estudio", c))
                .andExpect(jsonPath("$.sugestoes.arquitetura").doesNotExist())
                .andExpect(jsonPath("$.sugestoes['projeto-executivo'].projeto").value("Casa"))
                .andExpect(jsonPath("$.sugestoes['revisao-de-executivos']").doesNotExist());
        mvc.perform(multipart("/api/projetos/" + p + "/arquivos")
                        .file(new MockMultipartFile("arquivo", "Prancha.pdf", "application/pdf", "pdf".getBytes()))
                        .cookie(c))
                .andExpect(status().isCreated());
        mvc.perform(getCom("/api/estudio", c))
                .andExpect(jsonPath("$.sugestoes['revisao-de-executivos'].projeto").value("Casa"));
    }

    @Test
    void arquivoSoSaiPeloTrabalhoDoMesmoProjeto() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c, "Casa");
        String arquivo = corpo(mvc.perform(multipart("/api/projetos/" + p + "/arquivos")
                        .file(new MockMultipartFile("arquivo", "Prancha.pdf", "x/y", "conteudo".getBytes()))
                        .cookie(c)))
                .get("id")
                .asString();
        String certo = pedir(c, p, "revisao-de-executivos");
        assertEquals("Prancha.pdf", assumir().get("arquivos").get(0).get("nome").asString());
        String errado = pedir(c, projeto(c, "Outra casa"), "revisao-de-executivos");
        String fim = "/arquivos/" + arquivo + "/1";
        mvc.perform(getCom("/api/estudio/trabalhos/" + certo + fim, c))
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/pdf"))
                .andExpect(content().string("conteudo"));
        mvc.perform(getCom("/api/estudio/trabalhos/" + errado + fim, c)).andExpect(status().isNotFound());
        mvc.perform(get("/api/ponte/trabalhos/" + errado + fim).header("X-Estudio-Token", "segredo-de-teste"))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/ponte/trabalhos/" + certo + fim)).andExpect(status().isForbidden());
    }

    @Test
    void agenteRecebeAsEntregasDosOutrosNoMesmoProjeto() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String casa = projeto(c, "Casa");
        String setores = pedir(c, casa, "arquitetura");
        entregar(Map.of("resumo", "Três setores.", "desenho", Map.of("svg", "<svg/>", "legenda", "esquema")));
        pedir(c, projeto(c, "Outra casa"), "arquitetura");
        entregar(Map.of("resumo", "De outro projeto."));

        String volume = pedir(c, casa, "design-3d");
        JsonNode t = assumir();
        assertEquals(volume, t.get("id").asString());
        assertEquals(1, t.get("entregas").size());
        JsonNode e = t.get("entregas").get(0);
        assertEquals("arquitetura", e.get("agente").asString());
        assertEquals("PRONTO", e.get("estado").asString());
        assertEquals("<svg/>", e.get("resultado").get("desenho").get("svg").asString());
        ponte(
                        "/trabalhos/" + volume + "/resultado",
                        Map.of("vez", t.get("vez").asString(), "resultado", Map.of("resumo", "Volume.")))
                .andExpect(status().isNoContent());

        // Na devolução, recebe as entregas dos outros, e a própria vem só como anterior
        acao(c, setores, "devolver", Map.of("comentario", "Sala para o jardim")).andExpect(status().isOk());
        JsonNode refeito = assumir();
        assertEquals(setores, refeito.get("id").asString());
        assertEquals(1, refeito.get("entregas").size());
        assertEquals("design-3d", refeito.get("entregas").get(0).get("agente").asString());
    }

    @Test
    void entregaAprovadaViraPdfNosArquivosSemVoltarComoArquivoParaOsAgentes() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c, "Casa");
        String id = pedir(c, p, "arquitetura");
        entregar(Map.of("resumo", "Três setores."));
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos", c)).andExpect(jsonPath("$.length()").value(0));
        acao(c, id, "aprovar", Map.of("seguir", false)).andExpect(status().isOk());
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos", c))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].nome").value("Arquitetura - Conferir as pranchas.pdf"))
                .andExpect(jsonPath("$[0].versoes[0].agente").value("arquitetura"))
                .andExpect(jsonPath("$[0].versoes[0].abreNaTela").value(true));

        // O mesmo pedido aprovado de novo é outra versão, e religar o sistema não repete nenhuma
        String outro = pedir(c, p, "arquitetura");
        assertEquals(0, assumirEEntregar(Map.of("resumo", "Quatro setores.")).get("arquivos").size());
        acao(c, outro, "aprovar", Map.of("seguir", false)).andExpect(status().isOk());
        entregaEmArquivo.completar();
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos", c))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].versaoAtual").value(2));

        // Aprovado antes de isto existir: entra quando o sistema liga
        jdbc.update("delete from arquivo_versao");
        jdbc.update("delete from arquivo");
        entregaEmArquivo.completar();
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos", c)).andExpect(jsonPath("$[0].versaoAtual").value(2));
        jdbc.update("update projeto set etapa = 'EXECUTIVO'");
        mvc.perform(getCom("/api/estudio", c))
                .andExpect(jsonPath("$.sugestoes['revisao-de-executivos']").doesNotExist());
    }

    private ResultActions caderno(String id, String vez, byte[] corpo) throws Exception {
        return mvc.perform(post("/api/ponte/trabalhos/" + id + "/caderno")
                .param("vez", vez)
                .header("X-Estudio-Token", "segredo-de-teste")
                .contentType("application/pdf")
                .content(corpo));
    }

    private static final byte[] PDF = "%PDF-1.4\n%caderno de teste\n".getBytes(java.nio.charset.StandardCharsets.ISO_8859_1);

    private static final Map<String, Object> RESULTADO_COM_CADERNO = Map.of(
            "resumo", "Caderno pronto.",
            "caderno", Map.of("paginas", 1, "pranchas", List.of(Map.of("tipo", "capa", "titulo", "Capa")), "total", "R$ 10"));

    @Test
    void cadernoChegaPelaPonteEAprovarGuardaEleNosArquivos() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c, "Casa");
        String id = pedir(c, p, "projeto-executivo");
        JsonNode t = assumir();
        String vez = t.get("vez").asString();
        // Envio recusado: sem token, vez antiga, assinatura, agente errado
        mvc.perform(post("/api/ponte/trabalhos/" + id + "/caderno").param("vez", vez).contentType("application/pdf").content(PDF))
                .andExpect(status().isForbidden());
        caderno(id, UUID.randomUUID().toString(), PDF).andExpect(status().isConflict());
        caderno(id, vez, "nao e pdf".getBytes()).andExpect(status().isBadRequest());
        byte[] grande = new byte[(int) PonteController.CADERNO_MAXIMO + 1];
        System.arraycopy(PDF, 0, grande, 0, 5);
        caderno(id, vez, grande).andExpect(status().isBadRequest());
        // Resultado dizendo que tem caderno, sem ele enviado
        ponte("/trabalhos/" + id + "/resultado", Map.of("vez", vez, "resultado", RESULTADO_COM_CADERNO))
                .andExpect(status().isUnprocessableEntity());

        caderno(id, vez, PDF).andExpect(status().isNoContent());
        String primeira = jdbc.queryForObject("select caderno_pendente_chave from trabalho_agente where id = ?::uuid", String.class, id);
        assertTrue(armazenamento.objetos.containsKey(primeira));
        caderno(id, vez, PDF).andExpect(status().isNoContent());
        assertTrue(!armazenamento.objetos.containsKey(primeira), "o rascunho anterior é apagado");
        ponte("/trabalhos/" + id + "/resultado", Map.of("vez", vez, "resultado", RESULTADO_COM_CADERNO))
                .andExpect(status().isNoContent());

        mvc.perform(getCom("/api/estudio/trabalhos/" + id, c))
                .andExpect(jsonPath("$.resultado.caderno.paginas").value(1))
                .andExpect(jsonPath("$.resultado.caderno.total").value("R$ 10"));
        mvc.perform(getCom("/api/estudio/trabalhos/" + id + "/caderno", c))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "application/pdf"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Cache-Control", "private"))
                .andExpect(header().string("Content-Disposition", "inline"))
                .andExpect(content().bytes(PDF));
        mvc.perform(getCom("/api/estudio/trabalhos/" + id + "/caderno?baixar=1", c))
                .andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.startsWith("attachment")));
        Cookie ze = outroEscritorio();
        mvc.perform(getCom("/api/estudio/trabalhos/" + id + "/caderno", ze)).andExpect(status().isNotFound());

        // Fora de ANDANDO/DEVOLVIDO o envio é recusado
        caderno(id, vez, PDF).andExpect(status().isConflict());

        // Aprovar guarda o caderno em Arquivos, no lugar do PDF simples
        acao(c, id, "aprovar", Map.of("seguir", false)).andExpect(status().isOk());
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos", c))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].nome").value("Projeto executivo - Conferir as pranchas.pdf"))
                .andExpect(jsonPath("$[0].versoes[0].tamanho").value(PDF.length));
        mvc.perform(getCom("/api/estudio/trabalhos/" + id + "/caderno", c)).andExpect(status().isOk());
    }

    @Test
    void cadernoSoParaOExecutivoEDevolverERefazerTrocaORascunho() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c, "Casa");
        String outro = pedir(c, p, "arquitetura");
        JsonNode a = assumir();
        caderno(outro, a.get("vez").asString(), PDF).andExpect(status().isBadRequest());
        ponte("/trabalhos/" + outro + "/resultado", Map.of("vez", a.get("vez").asString(), "resultado", Map.of("resumo", "x")))
                .andExpect(status().isNoContent());

        String id = pedir(c, p, "projeto-executivo");
        JsonNode t = assumir();
        caderno(id, t.get("vez").asString(), PDF).andExpect(status().isNoContent());
        ponte("/trabalhos/" + id + "/resultado", Map.of("vez", t.get("vez").asString(), "resultado", RESULTADO_COM_CADERNO))
                .andExpect(status().isNoContent());
        String velha = jdbc.queryForObject("select caderno_chave from trabalho_agente where id = ?::uuid", String.class, id);

        acao(c, id, "devolver", Map.of("comentario", "Mais uma prancha")).andExpect(status().isOk());
        JsonNode de2 = assumir();
        // Novo resultado sem caderno apaga o rascunho antigo
        ponte("/trabalhos/" + id + "/resultado", Map.of("vez", de2.get("vez").asString(), "resultado", Map.of("resumo", "Sem caderno")))
                .andExpect(status().isNoContent());
        assertTrue(!armazenamento.objetos.containsKey(velha));
        mvc.perform(getCom("/api/estudio/trabalhos/" + id + "/caderno", c)).andExpect(status().isNotFound());

        // Sem caderno, aprovar guarda o PDF simples de antes
        acao(c, id, "aprovar", Map.of("seguir", false)).andExpect(status().isOk());
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos", c))
                .andExpect(jsonPath("$[0].nome").value("Projeto executivo - Conferir as pranchas.pdf"))
                .andExpect(jsonPath("$[0].versoes[0].tamanho").value(org.hamcrest.Matchers.not((int) PDF.length)));
    }

    @Test
    void outroEscritorioNaoVeNemMexe() throws Exception {
        Cookie ana = criarContaTitular("ana@studio.com");
        String p = projeto(ana, "Casa");
        String id = pedir(ana, p, "arquitetura");
        entregar(Map.of("resumo", "Pronto"));
        Cookie ze = outroEscritorio();
        mvc.perform(getCom("/api/estudio", ze))
                .andExpect(jsonPath("$.trabalhos.length()").value(0))
                .andExpect(jsonPath("$.sugestoes.arquitetura").doesNotExist());
        mvc.perform(getCom("/api/estudio/trabalhos/" + id, ze)).andExpect(status().isNotFound());
        acao(ze, id, "aprovar", Map.of()).andExpect(status().isNotFound());
        acao(ze, id, "devolver", Map.of("comentario", "x")).andExpect(status().isNotFound());
        mvc.perform(postJson(
                        "/api/estudio/trabalhos", Map.of("agente", "arquitetura", "projetoId", p, "pedido", "x"), ze))
                .andExpect(status().isNotFound());
        mvc.perform(getCom("/api/estudio")).andExpect(status().isUnauthorized());
    }

    @Test
    void recusaPedidoInvalidoETokenErrado() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c, "Casa");
        mvc.perform(postJson("/api/estudio/trabalhos", Map.of("agente", "outro", "projetoId", p, "pedido", " "), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.agente").exists())
                .andExpect(jsonPath("$.campos.pedido").exists());
        mvc.perform(postJson("/api/ponte/proximo", Map.of())).andExpect(status().isForbidden());
        mvc.perform(postJson("/api/ponte/proximo", Map.of()).header("X-Estudio-Token", "errado"))
                .andExpect(status().isForbidden());
        pedir(c, p, "arquitetura");
        JsonNode t = assumir();
        ponte(
                        "/trabalhos/" + t.get("id").asString() + "/resultado",
                        Map.of("vez", t.get("vez").asString(), "resultado", Map.of("semResumo", 1)))
                .andExpect(status().isBadRequest());
    }

    private static Map<String, Object> proposta(String id, String nome) {
        return Map.of("id", id, "nome", nome, "ideia", "Ideia " + nome, "porque", "p", "ganha", "g", "perde", "x");
    }

    @Test
    void fasesDoAmbienteAtualEPropostasComEscolhaQueSegueParaOExecutivo() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = pedir(c, projeto(c, "Casa"), "design-3d");
        entregar(Map.of("resumo", "Ambiente como está.", "fase", "atual"));
        acao(c, id, "aprovar", Map.of()).andExpect(status().isConflict());
        acao(c, id, "aprovar", Map.of()).andExpect(jsonPath("$.erro").value("fase_atual"));

        acao(c, id, "devolver", Map.of("propostas", true))
                .andExpect(jsonPath("$.estado").value("DEVOLVIDO"))
                .andExpect(jsonPath("$.rodada").value(2))
                .andExpect(jsonPath("$.comentario").isEmpty());
        JsonNode rodada2 = assumir();
        assertEquals("propostas", rodada2.get("fasePedida").asString());
        assertEquals("atual", rodada2.get("anterior").get("fase").asString());
        ponte(
                        "/trabalhos/" + id + "/resultado",
                        Map.of(
                                "vez", rodada2.get("vez").asString(),
                                "resultado",
                                        Map.of(
                                                "resumo", "Duas propostas.",
                                                "fase", "propostas",
                                                "propostas", List.of(proposta("a", "Sala aberta"), proposta("b", "Sala em L")))))
                .andExpect(status().isNoContent());

        acao(c, id, "devolver", Map.of("propostas", true)).andExpect(status().isConflict());
        acao(c, id, "aprovar", Map.of()).andExpect(status().isBadRequest());
        acao(c, id, "aprovar", Map.of("escolha", "z")).andExpect(status().isBadRequest());
        acao(c, id, "aprovar", Map.of("escolha", "b", "comentario", "Mais luz"))
                .andExpect(jsonPath("$.estado").value("APROVADO"))
                .andExpect(jsonPath("$.escolha").value("b"));

        // O 3D aprovado chama o executivo, que recebe a escolha
        JsonNode executivo = assumir();
        assertEquals("projeto-executivo", executivo.get("agente").asString());
        String pedido = executivo.get("pedido").asString();
        assertTrue(pedido.contains("Ela escolheu a proposta \"Sala em L\" (versão b do 3D): Ideia Sala em L."), pedido);
        assertTrue(pedido.endsWith("Comentário dela ao aprovar: Mais luz"), pedido);
        assertTrue(pedido.indexOf("Siga só ela") < pedido.indexOf("Comentário dela"), pedido);
        mvc.perform(getCom("/api/estudio/trabalhos/" + id, c)).andExpect(jsonPath("$.escolha").value("b"));
    }

    @Test
    void escolhaSoComPropostasEDevolverComComentarioLimpaAFase() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = pedir(c, projeto(c, "Casa"), "design-3d");
        entregar(Map.of("resumo", "Sem fase."));
        acao(c, id, "devolver", Map.of("propostas", true)).andExpect(status().isConflict());
        acao(c, id, "devolver", Map.of("propostas", true)).andExpect(jsonPath("$.erro").value("fase_errada"));
        acao(c, id, "aprovar", Map.of("escolha", "a")).andExpect(status().isBadRequest());
        acao(c, id, "aprovar", Map.of()).andExpect(jsonPath("$.escolha").isEmpty());
    }

    @Test
    void comentarioComumSobreOAmbienteAtualNaoPedePropostas() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = pedir(c, projeto(c, "Casa"), "design-3d");
        entregar(Map.of("resumo", "Ambiente.", "fase", "atual"));
        acao(c, id, "devolver", Map.of("propostas", true)).andExpect(status().isOk());
        assumir();
        jdbc.update("update trabalho_agente set estado = 'PRONTO', vez = null where id = ?::uuid", id);
        acao(c, id, "devolver", Map.of("comentario", "Porta mais à direita")).andExpect(status().isOk());
        JsonNode t = assumir();
        assertTrue(t.get("fasePedida").isNull());
        assertEquals("Porta mais à direita", t.get("comentario").asString());
    }

    @Test
    void correcaoCaiNoProximoDiaUtil() {
        assertEquals(LocalDate.of(2027, 1, 14), EstudioController.proximoDiaUtil(LocalDate.of(2027, 1, 13)));
        assertEquals(LocalDate.of(2027, 1, 18), EstudioController.proximoDiaUtil(LocalDate.of(2027, 1, 15)));
    }
}
