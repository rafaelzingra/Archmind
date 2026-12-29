package com.archmind.agenda;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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

class AgendaTest extends AcessoBase {

    private Map<String, Object> corpo(String titulo, String dia, String projetoId) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("titulo", titulo);
        m.put("tipo", "REUNIAO");
        m.put("dia", dia);
        m.put("inicio", "09:00");
        m.put("fim", "10:30");
        if (projetoId != null) {
            m.put("projetoId", projetoId);
        }
        return m;
    }

    private String criar(Cookie c, Map<String, Object> corpo) throws Exception {
        MvcResult r = mvc.perform(postJson("/api/compromissos", corpo, c))
                .andExpect(status().isCreated())
                .andReturn();
        return json.readTree(r.getResponse().getContentAsString()).get("id").asString();
    }

    private String projeto(Cookie c, String nome, String prazo) throws Exception {
        MvcResult r = mvc.perform(postJson(
                        "/api/projetos",
                        Map.of("nome", nome, "prazo", prazo, "areaM2", 50, "cliente", Map.of("nome", "Maria")),
                        c))
                .andExpect(status().isCreated())
                .andReturn();
        return json.readTree(r.getResponse().getContentAsString()).get("id").asString();
    }

    private MockHttpServletRequestBuilder com(MockHttpServletRequestBuilder b, Object corpo, Cookie c)
            throws Exception {
        return b.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(corpo)).cookie(c);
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
    void criaListaOrdenaEditaEExclui() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c, "Casa A", "2027-03-10");
        Map<String, Object> tarde = corpo("Tarde", "2027-03-10", null);
        tarde.put("inicio", "14:00");
        tarde.put("fim", "15:00");
        criar(c, tarde);
        String id = criar(c, corpo("  Cedo  ", "2027-03-10", p));
        criar(c, corpo("Fora", "2027-03-20", null));

        mvc.perform(getCom("/api/agenda?de=2027-03-08&ate=2027-03-14", c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.compromissos.length()").value(2))
                .andExpect(jsonPath("$.compromissos[0].titulo").value("Cedo"))
                .andExpect(jsonPath("$.compromissos[0].inicio").value("09:00"))
                .andExpect(jsonPath("$.compromissos[0].projeto.nome").value("Casa A"))
                .andExpect(jsonPath("$.compromissos[1].titulo").value("Tarde"))
                .andExpect(jsonPath("$.compromissos[1].projeto").isEmpty());

        Map<String, Object> novo = corpo("Visita", "2027-03-11", null);
        novo.put("tipo", "VISITA");
        mvc.perform(com(put("/api/compromissos/" + id), novo, c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tipo").value("VISITA"))
                .andExpect(jsonPath("$.dia").value("2027-03-11"))
                .andExpect(jsonPath("$.projeto").isEmpty());
        mvc.perform(deleteCom("/api/compromissos/" + id, c)).andExpect(status().isNoContent());
        mvc.perform(getCom("/api/compromissos/" + id, c))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("compromisso_nao_encontrado"));
        mvc.perform(deleteCom("/api/compromissos/" + id, c)).andExpect(status().isNotFound());
    }

    @Test
    void localEGravadoMantidoTrocadoELimpo() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        Map<String, Object> m = corpo("Obra", "2027-03-10", null);
        m.put("local", "  Rua das Flores, 10  ");
        String id = criar(c, m);
        mvc.perform(getCom("/api/compromissos/" + id, c)).andExpect(jsonPath("$.local").value("Rua das Flores, 10"));
        mvc.perform(getCom("/api/agenda?de=2027-03-08&ate=2027-03-14", c))
                .andExpect(jsonPath("$.compromissos[0].local").value("Rua das Flores, 10"));
        mvc.perform(com(put("/api/compromissos/" + id), corpo("Obra", "2027-03-10", null), c))
                .andExpect(jsonPath("$.local").value("Rua das Flores, 10"));
        Map<String, Object> troca = corpo("Obra", "2027-03-10", null);
        troca.put("local", "Escritório");
        mvc.perform(com(put("/api/compromissos/" + id), troca, c)).andExpect(jsonPath("$.local").value("Escritório"));
        troca.put("local", "");
        mvc.perform(com(put("/api/compromissos/" + id), troca, c)).andExpect(jsonPath("$.local").isEmpty());
        Map<String, Object> longo = corpo("Obra", "2027-03-10", null);
        longo.put("local", "a".repeat(121));
        mvc.perform(postJson("/api/compromissos", longo, c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.local").value("O local pode ter até 120 caracteres"));
        String semLocal = criar(c, corpo("Sem", "2027-03-10", null));
        mvc.perform(getCom("/api/compromissos/" + semLocal, c)).andExpect(jsonPath("$.local").isEmpty());
    }

    @Test
    void intervaloInclusivoEValidado() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        criar(c, corpo("A", "2027-03-08", null));
        criar(c, corpo("B", "2027-03-14", null));
        mvc.perform(getCom("/api/agenda?de=2027-03-08&ate=2027-03-14", c))
                .andExpect(jsonPath("$.compromissos.length()").value(2));
        mvc.perform(getCom("/api/agenda?de=2027-03-08&ate=2027-03-08", c))
                .andExpect(jsonPath("$.compromissos.length()").value(1));
        mvc.perform(getCom("/api/agenda?de=2027-01-01&ate=2027-02-11", c)).andExpect(status().isOk());
        mvc.perform(getCom("/api/agenda?de=2027-01-01&ate=2027-02-12", c)).andExpect(status().isBadRequest());
        mvc.perform(getCom("/api/agenda?de=2027-03-09&ate=2027-03-08", c)).andExpect(status().isBadRequest());
        mvc.perform(getCom("/api/agenda?de=x&ate=2027-03-08", c)).andExpect(status().isBadRequest());
        mvc.perform(getCom("/api/agenda", c)).andExpect(status().isBadRequest());
    }

    @Test
    void mudarODiaMantemHorario() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = criar(c, corpo("A", "2027-03-08", null));
        mvc.perform(com(patch("/api/compromissos/" + id + "/dia"), Map.of("dia", "2027-03-12"), c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dia").value("2027-03-12"))
                .andExpect(jsonPath("$.inicio").value("09:00"))
                .andExpect(jsonPath("$.fim").value("10:30"));
        mvc.perform(com(patch("/api/compromissos/" + id + "/dia"), Map.of("dia", "ontem"), c))
                .andExpect(status().isBadRequest());
        mvc.perform(com(patch("/api/compromissos/" + id + "/dia"), Map.of(), c))
                .andExpect(status().isBadRequest());
    }

    @Test
    void mudarODiaComHorarioGravaOsDois() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String url = "/api/compromissos/" + criar(c, corpo("A", "2027-03-08", null)) + "/dia";
        mvc.perform(com(patch(url), Map.of("dia", "2027-03-12", "inicio", "14:15", "fim", "15:45"), c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dia").value("2027-03-12"))
                .andExpect(jsonPath("$.inicio").value("14:15"))
                .andExpect(jsonPath("$.fim").value("15:45"));
        mvc.perform(com(patch(url), Map.of("dia", "2027-03-12", "inicio", "16:00"), c))
                .andExpect(status().isBadRequest());
        mvc.perform(com(patch(url), Map.of("dia", "2027-03-12", "inicio", "16:00", "fim", "15:00"), c))
                .andExpect(status().isBadRequest());
        mvc.perform(getCom("/api/agenda?de=2027-03-12&ate=2027-03-12", c))
                .andExpect(jsonPath("$.compromissos[0].inicio").value("14:15"));
    }

    @Test
    void prazosDeProjetosAparecemInclusiveEmObra() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c, "Casa A", "2027-03-10");
        projeto(c, "Casa B", "2027-03-10");
        projeto(c, "Casa Fora", "2027-04-10");
        for (String e : new String[] {"BRIEFING", "ESTUDO_PRELIMINAR", "ANTEPROJETO", "EXECUTIVO"}) {
            mvc.perform(postJson("/api/projetos/" + p + "/avancar", Map.of("etapaAtual", e), c))
                    .andExpect(status().isOk());
        }
        mvc.perform(getCom("/api/agenda?de=2027-03-08&ate=2027-03-14", c))
                .andExpect(jsonPath("$.prazos.length()").value(2))
                .andExpect(jsonPath("$.prazos[0].projetoNome").value("Casa A"))
                .andExpect(jsonPath("$.prazos[0].etapa").value("OBRA"))
                .andExpect(jsonPath("$.prazos[0].projetoId").value(p))
                .andExpect(jsonPath("$.prazos[0].dia").value("2027-03-10"))
                .andExpect(jsonPath("$.prazos[1].projetoNome").value("Casa B"));
    }

    @Test
    void semSessaoE401() throws Exception {
        mvc.perform(getCom("/api/agenda?de=2027-03-08&ate=2027-03-14")).andExpect(status().isUnauthorized());
        mvc.perform(postJson("/api/compromissos", Map.of())).andExpect(status().isUnauthorized());
        mvc.perform(getCom("/api/compromissos/x")).andExpect(status().isUnauthorized());
        mvc.perform(deleteCom("/api/compromissos/x")).andExpect(status().isUnauthorized());
        mvc.perform(put("/api/compromissos/x").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(patch("/api/compromissos/x/dia").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void escritoriosSaoIsolados() throws Exception {
        Cookie ana = criarContaTitular("ana@studio.com");
        Cookie ze = outroEscritorio();
        String pAna = projeto(ana, "Casa Ana", "2027-03-10");
        String id = criar(ana, corpo("Da Ana", "2027-03-10", pAna));
        String url = "/api/compromissos/" + id;

        mvc.perform(getCom("/api/agenda?de=2027-03-08&ate=2027-03-14", ze))
                .andExpect(jsonPath("$.compromissos.length()").value(0))
                .andExpect(jsonPath("$.prazos.length()").value(0));
        mvc.perform(getCom(url, ze)).andExpect(status().isNotFound());
        mvc.perform(com(put(url), corpo("X", "2027-03-10", null), ze)).andExpect(status().isNotFound());
        mvc.perform(com(patch(url + "/dia"), Map.of("dia", "2027-03-11"), ze)).andExpect(status().isNotFound());
        mvc.perform(deleteCom(url, ze)).andExpect(status().isNotFound());
        mvc.perform(postJson("/api/compromissos", corpo("X", "2027-03-10", pAna), ze))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.projeto").exists());
        String zeProjeto = projeto(ze, "Casa Ze", "2027-03-10");
        mvc.perform(com(put(url), corpo("X", "2027-03-10", zeProjeto), ana))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.projeto").exists());
        mvc.perform(getCom(url, ana))
                .andExpect(jsonPath("$.dia").value("2027-03-10"))
                .andExpect(jsonPath("$.titulo").value("Da Ana"));
    }

    @Test
    void validacoes() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        Map<String, Object> m = corpo("A", "2027-03-08", null);
        m.put("fim", "09:00");
        mvc.perform(postJson("/api/compromissos", m, c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.fim").exists());
        m.put("fim", "08:00");
        mvc.perform(postJson("/api/compromissos", m, c)).andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/compromissos", corpo("   ", "2027-03-08", null), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.titulo").exists());
        mvc.perform(postJson("/api/compromissos", corpo("a".repeat(121), "2027-03-08", null), c))
                .andExpect(status().isBadRequest());
        criar(c, corpo("a".repeat(120), "2027-03-08", null));
        Map<String, Object> t = corpo("A", "2027-03-08", null);
        t.put("tipo", "FESTA");
        mvc.perform(postJson("/api/compromissos", t, c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.tipo").value("Escolha Reunião ou Obra"));
        mvc.perform(postJson("/api/compromissos", corpo("A", "2027-03-08", "nao-uuid"), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.projeto").exists());
        mvc.perform(getCom("/api/compromissos/nao-uuid", c)).andExpect(status().isNotFound());
        mvc.perform(deleteCom("/api/compromissos/nao-uuid", c)).andExpect(status().isNotFound());
    }
}
