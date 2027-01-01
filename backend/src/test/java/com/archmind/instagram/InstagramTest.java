package com.archmind.instagram;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.archmind.acesso.AcessoBase;
import jakarta.servlet.http.Cookie;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

@org.springframework.test.context.TestPropertySource(properties = "archmind.estudio-token=segredo-de-teste")
class InstagramTest extends AcessoBase {

    /** Quarta-feira 30/12/2026, 12:00 em São Paulo: a semana atual começa em 28/12. */
    @BeforeEach
    void relogioFixo() {
        relogio.fixar(Instant.parse("2026-12-30T15:00:00Z"));
    }

    private ResultActions semana(Cookie c, String inicio, Map<String, Object> corpo) throws Exception {
        return mvc.perform(put("/api/instagram/semanas/" + inicio)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(corpo))
                .cookie(c));
    }

    private Map<String, Object> numeros(Object vis, Object seg, Object inter, Object visitas) {
        Map<String, Object> m = new HashMap<>();
        m.put("visualizacoes", vis);
        m.put("seguidores", seg);
        m.put("interacoes", inter);
        m.put("visitasPerfil", visitas);
        return m;
    }

    private Map<String, Object> pub(String titulo, String formato, String data, Object vis) {
        Map<String, Object> m = new HashMap<>();
        m.put("titulo", titulo);
        m.put("formato", formato);
        m.put("publicadaEm", data);
        m.put("visualizacoes", vis);
        return m;
    }

    private Map<String, Object> roteiro(String titulo, int cenas) {
        List<Map<String, String>> lista = new ArrayList<>();
        for (int i = 0; i < cenas; i++) {
            lista.add(Map.of("quando", i + "s", "texto", "Cena " + i));
        }
        return Map.of("titulo", titulo, "formato", "Vídeo de 30 segundos", "cenas", lista);
    }

    private String criarRoteiro(Cookie c, String titulo) throws Exception {
        MvcResult r = mvc.perform(postJson("/api/instagram/roteiros", roteiro(titulo, 2), c))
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
    void vazioDevolveQuatroSemanasSemNumeros() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.vazio").value(true))
                .andExpect(jsonPath("$.semanas.length()").value(4))
                .andExpect(jsonPath("$.semanas[0].inicio").value("2026-12-07"))
                .andExpect(jsonPath("$.semanas[3].inicio").value("2026-12-28"))
                .andExpect(jsonPath("$.semanas[3].fim").value("2027-01-03"))
                .andExpect(jsonPath("$.semanas[3].visualizacoes").doesNotExist())
                .andExpect(jsonPath("$.conta.seguidores").doesNotExist())
                .andExpect(jsonPath("$.conta.visualizacoes").doesNotExist())
                .andExpect(jsonPath("$.publicacoes.length()").value(0))
                .andExpect(jsonPath("$.roteiros.length()").value(0));
    }

    @Test
    void somaEDiferencaDeSeguidores() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        semana(c, "2026-12-07", numeros(100, 1000, 10, 5)).andExpect(status().isOk());
        semana(c, "2026-12-14", numeros(200, 1100, null, 7)).andExpect(status().isOk());
        semana(c, "2026-12-28", numeros(300, null, 30, null)).andExpect(status().isOk());
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.vazio").value(false))
                .andExpect(jsonPath("$.semanas[1].visualizacoes").value(200))
                .andExpect(jsonPath("$.semanas[2].visualizacoes").doesNotExist())
                .andExpect(jsonPath("$.conta.seguidores").value(1100))
                .andExpect(jsonPath("$.conta.seguidoresDiferenca").value(100))
                .andExpect(jsonPath("$.conta.visualizacoes").value(600))
                .andExpect(jsonPath("$.conta.interacoes").value(40))
                .andExpect(jsonPath("$.conta.visitasPerfil").value(12));
    }

    @Test
    void umaSemanaDeSeguidoresNaoTemDiferenca() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        semana(c, "2026-12-21", numeros(null, 500, null, null)).andExpect(status().isOk());
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.conta.seguidores").value(500))
                .andExpect(jsonPath("$.conta.seguidoresDiferenca").doesNotExist());
    }

    @Test
    void semanaGravaESubstitui() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        semana(c, "2026-12-28", numeros(10, 20, 30, 40))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.inicio").value("2026-12-28"))
                .andExpect(jsonPath("$.visitasPerfil").value(40));
        semana(c, "2026-12-28", numeros(0, null, null, null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.visualizacoes").value(0));
        Assertions.assertEquals(
                1, jdbc.queryForObject("select count(*) from instagram_semana", Integer.class));
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.semanas[3].visualizacoes").value(0))
                .andExpect(jsonPath("$.semanas[3].seguidores").doesNotExist());
        Assertions.assertEquals(
                "MANUAL", jdbc.queryForObject("select fonte from instagram_semana", String.class));
    }

    @Test
    void semanaValidaLimitesEInicio() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        semana(c, "2026-11-30", numeros(1, null, null, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.inicio").value("Escolha uma das últimas quatro semanas"));
        semana(c, "2027-01-04", numeros(1, null, null, null)).andExpect(status().isBadRequest());
        semana(c, "2026-12-29", numeros(1, null, null, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.inicio").exists());
        semana(c, "lixo", numeros(1, null, null, null)).andExpect(status().isBadRequest());
        semana(c, "2026-12-28", numeros(-1, null, null, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.visualizacoes").value("Informe um número inteiro de 0 a 999.999.999"));
        semana(c, "2026-12-28", numeros(null, 1000000000L, null, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.seguidores").exists());
        semana(c, "2026-12-28", numeros(null, null, 1.5, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.interacoes").exists());
        semana(c, "2026-12-28", numeros(null, null, null, "9"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.visitasPerfil").exists());
        semana(c, "2026-12-28", numeros(null, null, null, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.visualizacoes").value("Informe ao menos um número"));
        semana(c, "2026-12-28", numeros(999999999, null, null, null)).andExpect(status().isOk());
    }

    @Test
    void semanaAtualViraNaMeiaNoiteDeSaoPaulo() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        // domingo 27/12 23:30 em São Paulo já é segunda 28/12 02:30 em UTC
        relogio.fixar(Instant.parse("2026-12-28T02:30:00Z"));
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.semanas[3].inicio").value("2026-12-21"));
        relogio.fixar(Instant.parse("2026-12-28T03:30:00Z"));
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.semanas[3].inicio").value("2026-12-28"));
    }

    @Test
    void publicacoesTopTresEValidacoes() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        for (int i = 1; i <= 4; i++) {
            mvc.perform(postJson("/api/instagram/publicacoes", pub("Post " + i, "VIDEO", "2026-12-2" + i, i * 100), c))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.titulo").value("Post " + i));
        }
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.vazio").value(false))
                .andExpect(jsonPath("$.publicacoes.length()").value(3))
                .andExpect(jsonPath("$.publicacoes[0].titulo").value("Post 4"))
                .andExpect(jsonPath("$.publicacoes[2].titulo").value("Post 2"))
                .andExpect(jsonPath("$.publicacoes[0].formato").value("VIDEO"))
                .andExpect(jsonPath("$.publicacoes[0].publicadaEm").value("2026-12-24"));
        mvc.perform(postJson("/api/instagram/publicacoes", pub("", "VIDEO", "2026-12-20", 1), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.titulo").exists());
        mvc.perform(postJson("/api/instagram/publicacoes", pub("x".repeat(121), "VIDEO", "2026-12-20", 1), c))
                .andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/instagram/publicacoes", pub("A", "STORY", "2026-12-20", 1), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.formato").exists());
        mvc.perform(postJson("/api/instagram/publicacoes", pub("A", "FOTO", "2026-12-31", 1), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.publicadaEm").exists());
        mvc.perform(postJson("/api/instagram/publicacoes", pub("A", "FOTO", "2026-12-30", 1), c))
                .andExpect(status().isCreated());
        mvc.perform(postJson("/api/instagram/publicacoes", pub("A", "FOTO", "ontem", 1), c))
                .andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/instagram/publicacoes", pub("A", "FOTO", "2026-12-20", -5), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.visualizacoes").exists());
        mvc.perform(postJson("/api/instagram/publicacoes", pub("A", "FOTO", "2026-12-20", null), c))
                .andExpect(status().isBadRequest());
    }

    @Test
    void apagaPublicacao() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        MvcResult r = mvc.perform(postJson("/api/instagram/publicacoes", pub("A", "FOTO", "2026-12-20", 3), c))
                .andReturn();
        String id = json.readTree(r.getResponse().getContentAsString()).get("id").asString();
        mvc.perform(deleteCom("/api/instagram/publicacoes/" + id, c)).andExpect(status().isNoContent());
        mvc.perform(deleteCom("/api/instagram/publicacoes/" + id, c))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("publicacao_nao_encontrada"));
        mvc.perform(deleteCom("/api/instagram/publicacoes/lixo", c)).andExpect(status().isNotFound());
    }

    @Test
    void roteiroComCenasEmOrdemELimites() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(postJson("/api/instagram/roteiros", roteiro("Tour", 12), c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cenas.length()").value(12))
                .andExpect(jsonPath("$.cenas[1].texto").value("Cena 1"))
                .andExpect(jsonPath("$.tarefaId").doesNotExist());
        mvc.perform(postJson("/api/instagram/roteiros", roteiro("Tour", 0), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.cenas").exists());
        mvc.perform(postJson("/api/instagram/roteiros", roteiro("Tour", 13), c))
                .andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/instagram/roteiros", roteiro("", 1), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.titulo").exists());
        mvc.perform(postJson(
                        "/api/instagram/roteiros",
                        Map.of("titulo", "T", "formato", "f".repeat(61), "cenas", List.of(Map.of("quando", "0s", "texto", "a"))),
                        c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.formato").exists());
        mvc.perform(postJson(
                        "/api/instagram/roteiros",
                        Map.of("titulo", "T", "formato", "f", "cenas", List.of(Map.of("quando", "", "texto", "a" .repeat(301)))),
                        c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos['cenas.0.quando']").exists())
                .andExpect(jsonPath("$.campos['cenas.0.texto']").exists());
    }

    @Test
    void roteirosDoMaisNovoAoMaisAntigo() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        criarRoteiro(c, "Primeiro");
        relogio.avancar(Duration.ofMinutes(1));
        criarRoteiro(c, "Segundo");
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.vazio").value(false))
                .andExpect(jsonPath("$.roteiros[0].titulo").value("Segundo"))
                .andExpect(jsonPath("$.roteiros[1].titulo").value("Primeiro"));
    }

    @Test
    void tarefaUmaVezSoParaAProximaSexta() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = criarRoteiro(c, "Tour");
        MvcResult r = mvc.perform(postJson("/api/instagram/roteiros/" + id + "/tarefa", Map.of(), c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tarefa.titulo").value("Gravar: Tour"))
                .andExpect(jsonPath("$.tarefa.dia").value("2027-01-01"))
                .andReturn();
        String tarefaId = json.readTree(r.getResponse().getContentAsString()).get("tarefa").get("id").asString();
        mvc.perform(postJson("/api/instagram/roteiros/" + id + "/tarefa", Map.of(), c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tarefa.id").value(tarefaId))
                .andExpect(jsonPath("$.roteiro.tarefaId").value(tarefaId));
        Assertions.assertEquals(1, jdbc.queryForObject("select count(*) from tarefa", Integer.class));
        mvc.perform(getCom("/api/instagram", c)).andExpect(jsonPath("$.roteiros[0].tarefaId").value(tarefaId));
        mvc.perform(getCom("/api/tarefas", c)).andExpect(jsonPath("$[0].titulo").value("Gravar: Tour"));
    }

    @Test
    void proximaSextaContaASeguinteNaSextaENoFimDeSemana() throws Exception {
        criarContaTitular("ana@studio.com");
        String[][] casos = {
            {"2027-01-01T15:00:00Z", "2027-01-08"}, // sexta
            {"2027-01-02T15:00:00Z", "2027-01-08"}, // sábado
            {"2027-01-03T15:00:00Z", "2027-01-08"}, // domingo
            {"2027-01-04T15:00:00Z", "2027-01-08"}, // segunda
        };
        for (String[] caso : casos) {
            relogio.fixar(Instant.parse(caso[0]));
            Cookie c = cookieParaUsuario(jdbc.queryForObject("select id::text from usuario", String.class));
            String id = criarRoteiro(c, "R " + caso[0]);
            mvc.perform(postJson("/api/instagram/roteiros/" + id + "/tarefa", Map.of(), c))
                    .andExpect(jsonPath("$.tarefa.dia").value(caso[1]));
        }
    }

    @Test
    void proximaSextaUsaODiaDeSaoPauloNaMeiaNoite() throws Exception {
        // quinta 31/12 23:30 em São Paulo ainda e quinta (em UTC ja seria sexta 01/01)
        relogio.fixar(Instant.parse("2027-01-01T02:30:00Z"));
        Cookie c = criarContaTitular("ana@studio.com");
        String id = criarRoteiro(c, "Tour");
        mvc.perform(postJson("/api/instagram/roteiros/" + id + "/tarefa", Map.of(), c))
                .andExpect(jsonPath("$.tarefa.dia").value("2027-01-01"));
    }

    @Test
    void apagarATarefaSoltaOVinculoEApagarORoteiroMantemATarefa() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = criarRoteiro(c, "Tour");
        MvcResult r = mvc.perform(postJson("/api/instagram/roteiros/" + id + "/tarefa", Map.of(), c))
                .andReturn();
        String tarefaId = json.readTree(r.getResponse().getContentAsString()).get("tarefa").get("id").asString();
        mvc.perform(deleteCom("/api/tarefas/" + tarefaId, c)).andExpect(status().isNoContent());
        mvc.perform(getCom("/api/instagram", c)).andExpect(jsonPath("$.roteiros[0].tarefaId").doesNotExist());
        mvc.perform(postJson("/api/instagram/roteiros/" + id + "/tarefa", Map.of(), c))
                .andExpect(status().isCreated());
        mvc.perform(deleteCom("/api/instagram/roteiros/" + id, c)).andExpect(status().isNoContent());
        Assertions.assertEquals(1, jdbc.queryForObject("select count(*) from tarefa", Integer.class));
        Assertions.assertEquals(0, jdbc.queryForObject("select count(*) from instagram_cena", Integer.class));
        mvc.perform(deleteCom("/api/instagram/roteiros/" + id, c))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("roteiro_nao_encontrado"));
    }

    @Test
    void equipeRecebe403EmTodasAsRotas() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        Cookie equipe = criarMembro(c, "bia@studio.com", "EQUIPE");
        String rid = criarRoteiro(c, "Tour");
        String id = "00000000-0000-0000-0000-000000000001";
        mvc.perform(getCom("/api/instagram", equipe)).andExpect(status().isForbidden());
        semana(equipe, "2026-12-28", numeros(1, null, null, null)).andExpect(status().isForbidden());
        mvc.perform(postJson("/api/instagram/publicacoes", pub("A", "FOTO", "2026-12-20", 1), equipe))
                .andExpect(status().isForbidden());
        mvc.perform(deleteCom("/api/instagram/publicacoes/" + id, equipe)).andExpect(status().isForbidden());
        mvc.perform(postJson("/api/instagram/roteiros", roteiro("T", 1), equipe)).andExpect(status().isForbidden());
        mvc.perform(deleteCom("/api/instagram/roteiros/" + rid, equipe)).andExpect(status().isForbidden());
        mvc.perform(postJson("/api/instagram/roteiros/" + rid + "/tarefa", Map.of(), equipe))
                .andExpect(status().isForbidden());
        Assertions.assertEquals(0, jdbc.queryForObject("select count(*) from tarefa", Integer.class));
    }

    @Test
    void outroEscritorioNaoVeNemMexe() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        Cookie outro = outroEscritorio();
        String rid = criarRoteiro(c, "Tour");
        MvcResult r = mvc.perform(postJson("/api/instagram/publicacoes", pub("A", "FOTO", "2026-12-20", 3), c))
                .andReturn();
        String pid = json.readTree(r.getResponse().getContentAsString()).get("id").asString();
        semana(c, "2026-12-28", numeros(5, null, null, null)).andExpect(status().isOk());

        mvc.perform(getCom("/api/instagram", outro))
                .andExpect(jsonPath("$.vazio").value(true))
                .andExpect(jsonPath("$.roteiros.length()").value(0))
                .andExpect(jsonPath("$.publicacoes.length()").value(0))
                .andExpect(jsonPath("$.semanas[3].visualizacoes").doesNotExist());
        mvc.perform(deleteCom("/api/instagram/publicacoes/" + pid, outro))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("publicacao_nao_encontrada"));
        mvc.perform(deleteCom("/api/instagram/roteiros/" + rid, outro))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("roteiro_nao_encontrado"));
        mvc.perform(postJson("/api/instagram/roteiros/" + rid + "/tarefa", Map.of(), outro))
                .andExpect(status().isNotFound());
        Assertions.assertEquals(0, jdbc.queryForObject("select count(*) from tarefa", Integer.class));
        Assertions.assertEquals(
                1, jdbc.queryForObject("select count(*) from instagram_roteiro", Integer.class));
    }

    private void semanaDaMeta(String email, String inicio, Object vis, Object seg) {
        jdbc.update(
                """
                insert into instagram_semana (id, escritorio_id, inicio, visualizacoes, seguidores, fonte, criado_em)
                select gen_random_uuid(), escritorio_id, ?::date, ?, ?, 'API', now() from usuario where email = ?
                """,
                inicio,
                vis,
                seg,
                email);
    }

    @Test
    void semanaMistaVemCombinadaPorCampoEUmaSoPorInicio() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        semana(c, "2026-12-28", numeros(10, 200, 7, null)).andExpect(status().isOk());
        semanaDaMeta("ana@studio.com", "2026-12-28", 999, null);
        semana(c, "2026-12-21", numeros(5, null, null, null)).andExpect(status().isOk());

        mvc.perform(getCom("/api/instagram", c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.semanas.length()").value(4))
                .andExpect(jsonPath("$.semanas[3].inicio").value("2026-12-28"))
                .andExpect(jsonPath("$.semanas[3].visualizacoes").value(999))
                .andExpect(jsonPath("$.semanas[3].seguidores").value(200))
                .andExpect(jsonPath("$.semanas[3].interacoes").value(7))
                .andExpect(jsonPath("$.semanas[3].fonte").value("API"))
                .andExpect(jsonPath("$.semanas[3].fontes.visualizacoes").value("API"))
                .andExpect(jsonPath("$.semanas[3].fontes.seguidores").value("MANUAL"))
                .andExpect(jsonPath("$.semanas[3].fontes.visitasPerfil").doesNotExist())
                .andExpect(jsonPath("$.semanas[2].fonte").value("MANUAL"))
                .andExpect(jsonPath("$.semanas[2].fontes.visualizacoes").value("MANUAL"));

        // Digitar de novo mexe só na linha MANUAL; o valor da Meta segue valendo
        semana(c, "2026-12-28", numeros(11, 201, 8, null)).andExpect(status().isOk());
        Assertions.assertEquals(
                999L,
                jdbc.queryForObject(
                        "select visualizacoes from instagram_semana where inicio = '2026-12-28' and fonte = 'API'",
                        Long.class));
        Assertions.assertEquals(
                2, jdbc.queryForObject("select count(*) from instagram_semana where inicio = '2026-12-28'", Integer.class));
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.semanas[3].visualizacoes").value(999))
                .andExpect(jsonPath("$.semanas[3].seguidores").value(201));
    }

    @Test
    void ponteDevolveASemanaMistaIgualAoGet() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        semana(c, "2026-12-28", numeros(10, 200, null, null)).andExpect(status().isOk());
        semanaDaMeta("ana@studio.com", "2026-12-28", 999, null);
        semana(c, "2026-12-21", numeros(5, null, null, null)).andExpect(status().isOk());
        mvc.perform(postJson("/api/instagram/sugestoes", Map.of(), c)).andExpect(status().isCreated());
        MvcResult r = mvc.perform(postJson("/api/ponte/proximo", Map.of())
                        .header("X-Estudio-Token", "segredo-de-teste"))
                .andExpect(status().isOk())
                .andReturn();
        var semanas = json.readTree(r.getResponse().getContentAsString()).get("escritorio").get("instagram").get("semanas");
        Assertions.assertEquals(2, semanas.size());
        Assertions.assertEquals("2026-12-28", semanas.get(0).get("inicio").asString());
        Assertions.assertEquals(999, semanas.get(0).get("visualizacoes").asInt());
        Assertions.assertEquals(200, semanas.get(0).get("seguidores").asInt());
        Assertions.assertEquals("API", semanas.get(0).get("fonte").asString());
        Assertions.assertEquals("MANUAL", semanas.get(0).get("fontes").get("seguidores").asString());
        Assertions.assertEquals("MANUAL", semanas.get(1).get("fonte").asString());
    }

    @Test
    void publicacaoDaMetaTemFonteENaoSeApaga() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        jdbc.update(
                """
                insert into instagram_publicacao (id, escritorio_id, titulo, formato, publicada_em, visualizacoes,
                                                  fonte, externo_id, criado_em)
                select gen_random_uuid(), escritorio_id, 'Da Meta', 'VIDEO', '2026-12-20', 50, 'API', 'ig-1', now()
                from usuario where email = 'ana@studio.com'
                """);
        mvc.perform(postJson("/api/instagram/publicacoes", pub("Minha", "FOTO", "2026-12-21", 3), c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fonte").value("MANUAL"))
                .andExpect(jsonPath("$.apagavel").value(true));
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.publicacoes[0].fonte").value("API"))
                .andExpect(jsonPath("$.publicacoes[0].apagavel").value(false))
                .andExpect(jsonPath("$.publicacoes[1].apagavel").value(true))
                .andExpect(jsonPath("$.vazio").value(false));
        String id = jdbc.queryForObject("select id::text from instagram_publicacao where fonte = 'API'", String.class);
        mvc.perform(deleteCom("/api/instagram/publicacoes/" + id, c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("publicacao_da_meta"));
        Assertions.assertEquals(
                2, jdbc.queryForObject("select count(*) from instagram_publicacao", Integer.class));
    }
}
