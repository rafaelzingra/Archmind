package com.archmind.instagram;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.archmind.acesso.AcessoBase;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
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
