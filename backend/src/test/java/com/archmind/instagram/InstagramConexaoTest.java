package com.archmind.instagram;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.archmind.acesso.AcessoBase;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MvcResult;

@Import(InstagramConexaoTest.ConfigMeta.class)
@TestPropertySource(
        properties = {
            "archmind.meta.app-id=app-teste",
            "archmind.meta.app-secret=segredo-do-app",
            "archmind.meta.redirect-uri=http://localhost:5173/api/instagram/conexao/retorno",
            "archmind.instagram.token-chave=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="
        })
class InstagramConexaoTest extends AcessoBase {

    @TestConfiguration
    static class ConfigMeta {
        @Bean
        @Primary
        MetaSimulada metaSimulada() {
            return new MetaSimulada();
        }
    }

    @Autowired
    MetaSimulada meta;

    /** Quarta-feira 30/12/2026, 12:00 em São Paulo. */
    @BeforeEach
    void preparar() {
        relogio.fixar(Instant.parse("2026-12-30T15:00:00Z"));
        meta.reiniciar();
    }

    private String stateDe(Cookie c) throws Exception {
        MvcResult r = mvc.perform(postJson("/api/instagram/conexao/iniciar", Map.of(), c))
                .andExpect(status().isOk())
                .andReturn();
        String url = json.readTree(r.getResponse().getContentAsString()).get("url").asString();
        assertTrue(url.startsWith("https://meta.exemplo/login?state="));
        return url.substring(url.indexOf("state=") + 6);
    }

    private MvcResult retorno(String code, String state) throws Exception {
        return mvc.perform(get("/api/instagram/conexao/retorno?code=" + code + "&state=" + state))
                .andExpect(status().isFound())
                .andReturn();
    }

    private String destino(MvcResult r) {
        return r.getResponse().getHeader("Location");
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

    private Cookie conectado(String email) throws Exception {
        Cookie c = criarContaTitular(email);
        assertEquals("/instagram?conexao=ok", destino(retorno("abc", stateDe(c))));
        return c;
    }

    @Test
    void desconectadaPorPadraoEIniciarDevolveOEnderecoDaMeta() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.conexao.situacao").value("DESCONECTADA"))
                .andExpect(jsonPath("$.conexao.conta").value((Object) null))
                .andExpect(jsonPath("$.conexao.atualizadaEm").value((Object) null))
                .andExpect(jsonPath("$.conexao.contas.length()").value(0));
        stateDe(c);
        assertEquals(1, jdbc.queryForObject("select count(*) from instagram_estado_login", Integer.class));
    }

    @Test
    void retornoComUmaContaConectaEBuscaOsNumeros() throws Exception {
        Cookie c = conectado("ana@studio.com");
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.conexao.situacao").value("CONECTADA"))
                .andExpect(jsonPath("$.conexao.conta").value("@studio"))
                .andExpect(jsonPath("$.conexao.atualizadaEm").value("2026-12-30T15:00:00Z"))
                .andExpect(jsonPath("$.conexao.ultimoErro").value((Object) null))
                .andExpect(jsonPath("$.semanas[3].visualizacoes").value(1000))
                .andExpect(jsonPath("$.semanas[3].seguidores").value(5000))
                .andExpect(jsonPath("$.semanas[3].fonte").value("API"))
                .andExpect(jsonPath("$.semanas[0].interacoes").value(80))
                .andExpect(jsonPath("$.publicacoes[0].titulo").value("Tour pela casa"))
                .andExpect(jsonPath("$.publicacoes[0].apagavel").value(false))
                .andExpect(jsonPath("$.vazio").value(false));
        // Seguidor só na semana atual
        mvc.perform(getCom("/api/instagram", c)).andExpect(jsonPath("$.semanas[2].seguidores").value((Object) null));
    }

    @Test
    void tokenFicaCifradoNoBancoEForaDeTodaResposta() throws Exception {
        Cookie c = conectado("ana@studio.com");
        byte[] cifrado = jdbc.queryForObject("select token_cifrado from instagram_conexao", byte[].class);
        assertNotNull(cifrado);
        assertFalse(new String(cifrado, java.nio.charset.StandardCharsets.ISO_8859_1).contains("longo-curto-abc"));
        assertEquals("longo-curto-abc", meta.ultimoTokenUsado);
        String corpo = mvc.perform(getCom("/api/instagram", c)).andReturn().getResponse().getContentAsString();
        assertFalse(corpo.contains("longo-") || corpo.contains("curto-") || corpo.contains("token"), corpo);
    }

    @Test
    void retornoComVariasContasPedeEscolhaENenhumaDaErro() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        meta.contas = new java.util.ArrayList<>(
                java.util.List.of(new MetaClient.Conta("ig-1", "@studio"), new MetaClient.Conta("ig-2", "@outra")));
        assertEquals("/instagram?conexao=escolher", destino(retorno("abc", stateDe(c))));
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.conexao.situacao").value("ESCOLHER"))
                .andExpect(jsonPath("$.conexao.contas.length()").value(2))
                .andExpect(jsonPath("$.conexao.contas[1].id").value("ig-2"))
                .andExpect(jsonPath("$.conexao.contas[1].nome").value("@outra"))
                .andExpect(jsonPath("$.semanas[3].visualizacoes").value((Object) null));

        mvc.perform(postJson("/api/instagram/conexao/escolher", Map.of("id", "nao-existe"), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.id").exists());
        mvc.perform(postJson("/api/instagram/conexao/escolher", Map.of("id", "ig-2"), c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.situacao").value("CONECTADA"))
                .andExpect(jsonPath("$.conta").value("@outra"));
        mvc.perform(getCom("/api/instagram", c)).andExpect(jsonPath("$.semanas[3].visualizacoes").value(1000));
        mvc.perform(postJson("/api/instagram/conexao/escolher", Map.of("id", "ig-1"), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("estado_mudou"));

        Cookie outro = outroEscritorio();
        meta.contas = new java.util.ArrayList<>();
        assertEquals("/instagram?conexao=erro&motivo=sem_conta", destino(retorno("abc", stateDe(outro))));
        mvc.perform(getCom("/api/instagram", outro)).andExpect(jsonPath("$.conexao.situacao").value("DESCONECTADA"));
    }

    @Test
    void loginRecusadoNaoGravaNada() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        meta.recusarLogin = true;
        assertEquals("/instagram?conexao=erro&motivo=recusado", destino(retorno("abc", stateDe(c))));
        MvcResult r = mvc.perform(get("/api/instagram/conexao/retorno?error=access_denied&state=" + stateDe(c)))
                .andReturn();
        assertEquals("/instagram?conexao=erro&motivo=recusado", destino(r));
        assertEquals(0, jdbc.queryForObject("select count(*) from instagram_conexao", Integer.class));
    }

    @Test
    void stateInvalidoVencidoReusadoOuSemEleNaoGrava() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        assertEquals("/instagram?conexao=erro&motivo=state", destino(retorno("abc", "inventado")));
        assertEquals(
                "/instagram?conexao=erro&motivo=state",
                destino(mvc.perform(get("/api/instagram/conexao/retorno?code=abc")).andReturn()));

        String vencido = stateDe(c);
        relogio.fixar(Instant.parse("2026-12-30T15:11:00Z"));
        assertEquals("/instagram?conexao=erro&motivo=state", destino(retorno("abc", vencido)));

        String uma = stateDe(c);
        assertEquals("/instagram?conexao=ok", destino(retorno("abc", uma)));
        assertEquals("/instagram?conexao=erro&motivo=state", destino(retorno("abc", uma)));
        assertEquals(1, jdbc.queryForObject("select count(*) from instagram_conexao", Integer.class));
    }

    @Test
    void stateGravaNoEscritorioDeQuemPediuEOutroNaoVe() throws Exception {
        Cookie ana = criarContaTitular("ana@studio.com");
        Cookie ze = outroEscritorio();
        retorno("abc", stateDe(ana));
        mvc.perform(getCom("/api/instagram", ze))
                .andExpect(jsonPath("$.conexao.situacao").value("DESCONECTADA"))
                .andExpect(jsonPath("$.conexao.conta").value((Object) null))
                .andExpect(jsonPath("$.semanas[3].visualizacoes").value((Object) null));
        mvc.perform(getCom("/api/instagram", ana)).andExpect(jsonPath("$.conexao.conta").value("@studio"));
    }

    @Test
    void tokenColadoConectaOuERecusado() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(postJson("/api/instagram/conexao/token", Map.of("token", "  cole-aqui  "), c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.situacao").value("CONECTADA"))
                .andExpect(jsonPath("$.conta").value("@studio"));
        assertEquals("longo-cole-aqui", meta.ultimoTokenUsado);

        meta.recusarLogin = true;
        mvc.perform(postJson("/api/instagram/conexao/token", Map.of("token", "ruim"), c))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.erro").value("token_invalido"))
                .andExpect(jsonPath("$.campos.token").exists());
        meta.recusarLogin = false;
        meta.contas = new java.util.ArrayList<>();
        mvc.perform(postJson("/api/instagram/conexao/token", Map.of("token", "sem-conta"), c))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.campos.token").exists());
        mvc.perform(postJson("/api/instagram/conexao/token", Map.of("token", ""), c))
                .andExpect(status().isBadRequest());
        mvc.perform(postJson("/api/instagram/conexao/token", Map.of("token", "x".repeat(2001)), c))
                .andExpect(status().isBadRequest());
        // A conexão boa de antes segue de pé
        mvc.perform(getCom("/api/instagram", c)).andExpect(jsonPath("$.conexao.situacao").value("CONECTADA"));
    }

    @Test
    void desconectarApagaOTokenEMantemOsDados() throws Exception {
        Cookie c = conectado("ana@studio.com");
        mvc.perform(deleteCom("/api/instagram/conexao", c)).andExpect(status().isNoContent());
        assertNull(jdbc.queryForObject("select token_cifrado from instagram_conexao", byte[].class));
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(jsonPath("$.conexao.situacao").value("DESCONECTADA"))
                .andExpect(jsonPath("$.conexao.conta").value((Object) null))
                .andExpect(jsonPath("$.semanas[3].visualizacoes").value(1000))
                .andExpect(jsonPath("$.publicacoes.length()").value(1));
        mvc.perform(deleteCom("/api/instagram/conexao", c)).andExpect(status().isNoContent());
        Cookie sem = outroEscritorio();
        mvc.perform(deleteCom("/api/instagram/conexao", sem)).andExpect(status().isNoContent());
    }

    @Test
    void sincronizacaoQueTerminaDepoisDeDesconectarNaoGrava() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        meta.aoBuscar = () -> {
            try {
                mvc.perform(deleteCom("/api/instagram/conexao", c)).andExpect(status().isNoContent());
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        };
        assertEquals("/instagram?conexao=ok", destino(retorno("abc", stateDe(c))));
        assertEquals(0, jdbc.queryForObject("select count(*) from instagram_semana", Integer.class));
        assertEquals(0, jdbc.queryForObject("select count(*) from instagram_publicacao", Integer.class));
        mvc.perform(getCom("/api/instagram", c)).andExpect(jsonPath("$.conexao.situacao").value("DESCONECTADA"));
    }

    @Test
    void sincronizacaoQueTerminaDepoisDeTrocarDeContaNaoGravaDadosDaContaAntiga() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        meta.aoBuscar = () -> {
            meta.aoBuscar = null;
            jdbc.update("update instagram_conexao set conta_id = 'ig-9', usuario = '@nova'");
        };
        retorno("abc", stateDe(c));
        assertEquals(0, jdbc.queryForObject("select count(*) from instagram_semana", Integer.class));
        assertEquals(0, jdbc.queryForObject("select count(*) from instagram_publicacao", Integer.class));
    }

    @Test
    void travaAtivaImpedeOutraSincronizacaoEExpiraEmCincoMinutos() throws Exception {
        Cookie c = conectado("ana@studio.com");
        jdbc.update("update instagram_conexao set sincronizando_desde = ?", java.time.OffsetDateTime.now(relogio).minusSeconds(60));
        int antes = meta.chamadasDeBusca.get();
        mvc.perform(postJson("/api/instagram/conexao/atualizar", Map.of(), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("atualizando"));
        assertEquals(antes, meta.chamadasDeBusca.get());
        jdbc.update("update instagram_conexao set sincronizando_desde = ?", java.time.OffsetDateTime.now(relogio).minusSeconds(301));
        mvc.perform(postJson("/api/instagram/conexao/atualizar", Map.of(), c)).andExpect(status().isOk());
        assertTrue(meta.chamadasDeBusca.get() > antes);
    }

    @Test
    void rotasDeConexaoExigemSessaoETitular() throws Exception {
        Cookie ana = criarContaTitular("ana@studio.com");
        Cookie equipe = criarMembro(ana, "bia@studio.com", "EQUIPE");
        String[][] rotas = {
            {"POST", "/api/instagram/conexao/iniciar"},
            {"POST", "/api/instagram/conexao/token"},
            {"POST", "/api/instagram/conexao/escolher"},
            {"POST", "/api/instagram/conexao/atualizar"},
            {"DELETE", "/api/instagram/conexao"},
            // O retorno só aceita GET: o mesmo caminho em POST segue fechado
            {"POST", "/api/instagram/conexao/retorno"}
        };
        for (String[] r : rotas) {
            var semSessao = r[0].equals("POST")
                    ? postJson(r[1], Map.of("token", "x", "id", "x"))
                    : deleteCom(r[1]);
            mvc.perform(semSessao).andExpect(status().isUnauthorized());
            var comEquipe = r[0].equals("POST")
                    ? postJson(r[1], Map.of("token", "x", "id", "x"), equipe)
                    : deleteCom(r[1], equipe);
            mvc.perform(comEquipe).andExpect(status().isForbidden());
        }
        mvc.perform(getCom("/api/instagram", equipe)).andExpect(status().isForbidden());
    }

    @Test
    void retornoNaoPrecisaDeSessaoNemDeCookie() throws Exception {
        MvcResult r = mvc.perform(get("/api/instagram/conexao/retorno?code=x&state=y"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "/instagram?conexao=erro&motivo=state"))
                .andReturn();
        assertNotNull(r);
    }
}
