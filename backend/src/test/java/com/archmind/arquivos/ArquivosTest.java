package com.archmind.arquivos;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.archmind.acesso.AcessoBase;
import jakarta.servlet.http.Cookie;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

class ArquivosTest extends AcessoBase {

    @Autowired
    ArmazenamentoFalso falso;

    @BeforeEach
    void limparArmazenamento() {
        falso.limpar();
    }

    private String projeto(Cookie c) throws Exception {
        MvcResult r = mvc.perform(postJson(
                        "/api/projetos",
                        Map.of("nome", "Casa", "prazo", "2027-03-10", "areaM2", 100, "cliente", Map.of("nome", "Maria")),
                        c))
                .andExpect(status().isCreated())
                .andReturn();
        return json.readTree(r.getResponse().getContentAsString()).get("id").asString();
    }

    private MockMultipartHttpServletRequestBuilder envio(String projeto, String nome, byte[] conteudo, Cookie... c) {
        var req = multipart("/api/projetos/" + projeto + "/arquivos")
                .file(new MockMultipartFile("arquivo", nome, "application/x-qualquer", conteudo));
        if (c.length > 0) {
            req.cookie(c);
        }
        return req;
    }

    private MvcResult enviar(String projeto, String nome, Cookie c) throws Exception {
        return mvc.perform(envio(projeto, nome, "abc".getBytes(), c)).andReturn();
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
    void enviaCriaV1EReenvioCriaV2() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c);
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos", c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        mvc.perform(envio(p, "Planta.PDF", "um".getBytes(), c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nome").value("Planta.PDF"))
                .andExpect(jsonPath("$.versaoAtual").value(1))
                .andExpect(jsonPath("$.versoes.length()").value(1))
                .andExpect(jsonPath("$.versoes[0].numero").value(1))
                .andExpect(jsonPath("$.versoes[0].tamanho").value(2))
                .andExpect(jsonPath("$.versoes[0].enviadoPor.nome").value("Ana"))
                .andExpect(jsonPath("$.versoes[0].abreNaTela").value(true));
        mvc.perform(envio(p, "planta.pdf", "tres".getBytes(), c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nome").value("Planta.PDF"))
                .andExpect(jsonPath("$.versaoAtual").value(2))
                .andExpect(jsonPath("$.versoes[0].numero").value(2))
                .andExpect(jsonPath("$.versoes[1].numero").value(1));
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos", c))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].versoes.length()").value(2));
        assertEquals(2, falso.objetos.size());
        // a chave nunca usa o nome enviado
        falso.objetos.keySet().forEach(k -> assertFalse(k.toLowerCase().contains("planta")));
    }

    @Test
    void listaOrdenadaPorNomeSemMaiusculas() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c);
        enviar(p, "b.png", c);
        enviar(p, "A.dwg", c);
        enviar(p, "c.pdf", c);
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos", c))
                .andExpect(jsonPath("$[0].nome").value("A.dwg"))
                .andExpect(jsonPath("$[1].nome").value("b.png"))
                .andExpect(jsonPath("$[2].nome").value("c.pdf"));
    }

    @Test
    void recusaVazioGrandeENomeInvalido() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c);
        mvc.perform(envio(p, "a.pdf", new byte[0], c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erro").value("arquivo_vazio"));
        mvc.perform(envio(p, "a.pdf", new byte[50 * 1024 * 1024 + 1], c))
                .andExpect(status().isPayloadTooLarge())
                .andExpect(jsonPath("$.erro").value("arquivo_grande"));
        mvc.perform(envio(p, "a.pdf", new byte[50 * 1024 * 1024], c)).andExpect(status().isCreated());
        falso.limpar();
        for (String ruim : new String[] {
            "a/b.pdf", "a\\b.pdf", "a\rb.pdf", "a\nb.pdf", "a\u0000b.pdf", "a\u007fb.pdf", "x".repeat(201), "  "
        }) {
            mvc.perform(envio(p, ruim, "x".getBytes(), c))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.erro").value("nome_invalido"));
        }
        mvc.perform(envio(p, "x".repeat(200), "x".getBytes(), c)).andExpect(status().isCreated());
        mvc.perform(multipart("/api/projetos/" + p + "/arquivos").cookie(c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erro").value("arquivo_vazio"));
        assertEquals(1, falso.objetos.size());
    }

    @Test
    void abreNaTelaSoNasQuatroExtensoes() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c);
        String[] nomes = {"a.pdf", "b.PNG", "c.jpg", "d.jpeg", "e.svg", "f.dwg", "g.html", "semponto"};
        String[] tipos = {"application/pdf", "image/png", "image/jpeg", "image/jpeg"};
        boolean[] abre = {true, true, true, true, false, false, false, false};
        for (int i = 0; i < nomes.length; i++) {
            MvcResult r = enviar(p, nomes[i], c);
            assertEquals(201, r.getResponse().getStatus());
            var a = json.readTree(r.getResponse().getContentAsString());
            assertEquals(abre[i], a.get("versoes").get(0).get("abreNaTela").asBoolean(), nomes[i]);
            MvcResult l = mvc.perform(getCom(
                            "/api/projetos/" + p + "/arquivos/" + a.get("id").asString() + "/versoes/1/link", c))
                    .andExpect(status().isOk())
                    .andReturn();
            var link = json.readTree(l.getResponse().getContentAsString());
            assertEquals(abre[i], link.get("abreNaTela").asBoolean(), nomes[i]);
            assertNotNull(link.get("expiraEm"));
            var usado = falso.links.get(falso.links.size() - 1);
            assertEquals(java.time.Duration.ofMinutes(5), usado.validade());
            if (abre[i]) {
                assertEquals("inline", usado.contentDisposition());
                assertEquals(tipos[i], usado.contentType());
            } else {
                assertEquals("application/octet-stream", usado.contentType());
                assertTrue(usado.contentDisposition().startsWith("attachment; filename*=UTF-8''"));
            }
            assertTrue(link.get("url").asString().contains("X-Amz-Expires=300"));
        }
    }

    @Test
    void nomeComAcentoVaiCodificadoNoLink() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c);
        var a = json.readTree(enviar(p, "Prancha ç.dwg", c).getResponse().getContentAsString());
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos/" + a.get("id").asString() + "/versoes/1/link", c))
                .andExpect(status().isOk());
        assertEquals(
                "attachment; filename*=UTF-8''Prancha%20%C3%A7.dwg",
                falso.links.get(0).contentDisposition());
    }

    @Test
    void baixarForcaAnexoComNomeOriginalEAbrirSegueInline() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c);
        var a = json.readTree(enviar(p, "Planta ç.pdf", c).getResponse().getContentAsString());
        String base = "/api/projetos/" + p + "/arquivos/" + a.get("id").asString() + "/versoes/1/link";
        mvc.perform(getCom(base, c)).andExpect(status().isOk());
        var inline = falso.links.get(0);
        assertEquals("inline", inline.contentDisposition());
        assertEquals("application/pdf", inline.contentType());
        mvc.perform(getCom(base + "?baixar=true", c)).andExpect(status().isOk());
        var anexo = falso.links.get(1);
        assertEquals("attachment; filename*=UTF-8''Planta%20%C3%A7.pdf", anexo.contentDisposition());
        assertEquals("application/octet-stream", anexo.contentType());
        var s = json.readTree(enviar(p, "logo.svg", c).getResponse().getContentAsString());
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos/" + s.get("id").asString() + "/versoes/1/link", c))
                .andExpect(status().isOk());
        assertTrue(falso.links.get(2).contentDisposition().startsWith("attachment"));
    }

    @Test
    void linkDeVersaoInexistenteE404() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c);
        var a = json.readTree(enviar(p, "a.pdf", c).getResponse().getContentAsString());
        String base = "/api/projetos/" + p + "/arquivos/" + a.get("id").asString();
        mvc.perform(getCom(base + "/versoes/2/link", c)).andExpect(status().isNotFound());
        mvc.perform(getCom(base + "/versoes/x/link", c)).andExpect(status().isNotFound());
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos/nao-uuid/versoes/1/link", c))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("arquivo_nao_encontrado"));
        mvc.perform(getCom("/api/projetos/nao-uuid/arquivos", c))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("projeto_nao_encontrado"));
        mvc.perform(getCom("/api/projetos/" + java.util.UUID.randomUUID() + "/arquivos", c))
                .andExpect(status().isNotFound());
    }

    @Test
    void semSessaoE401() throws Exception {
        String id = java.util.UUID.randomUUID().toString();
        mvc.perform(getCom("/api/projetos/" + id + "/arquivos")).andExpect(status().isUnauthorized());
        mvc.perform(envio(id, "a.pdf", "x".getBytes())).andExpect(status().isUnauthorized());
        mvc.perform(getCom("/api/projetos/" + id + "/arquivos/" + id + "/versoes/1/link"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void escritoriosSaoIsolados() throws Exception {
        Cookie ana = criarContaTitular("ana@studio.com");
        Cookie ze = outroEscritorio();
        String p = projeto(ana);
        var a = json.readTree(enviar(p, "a.pdf", ana).getResponse().getContentAsString());
        String arq = a.get("id").asString();
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos", ze)).andExpect(status().isNotFound());
        mvc.perform(envio(p, "b.pdf", "x".getBytes(), ze)).andExpect(status().isNotFound());
        mvc.perform(getCom("/api/projetos/" + p + "/arquivos/" + arq + "/versoes/1/link", ze))
                .andExpect(status().isNotFound());
        // arquivo de outro projeto do mesmo escritório não vale pelo projeto errado
        String p2 = projeto(ana);
        mvc.perform(getCom("/api/projetos/" + p2 + "/arquivos/" + arq + "/versoes/1/link", ana))
                .andExpect(status().isNotFound());
        mvc.perform(getCom("/api/projetos/" + p2 + "/arquivos", ana)).andExpect(jsonPath("$.length()").value(0));
        assertEquals(1, falso.objetos.size());
        assertTrue(falso.links.isEmpty());
    }

    @Test
    void equipeTambemEnvia() throws Exception {
        Cookie ana = criarContaTitular("ana@studio.com");
        Cookie bia = criarMembro(ana, "bia@studio.com", "EQUIPE");
        String p = projeto(ana);
        mvc.perform(envio(p, "a.pdf", "x".getBytes(), bia))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.versoes[0].enviadoPor.nome").value("Bia"));
    }

    @Test
    void enviosSimultaneosDoMesmoNomeViramVersoesDistintas() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String p = projeto(c);
        int n = 3;
        ExecutorService pool = Executors.newFixedThreadPool(n);
        try {
            List<Future<Integer>> fs = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                Callable<Integer> t = () -> mvc.perform(envio(p, "Mesmo.pdf", "x".getBytes(), c))
                        .andReturn()
                        .getResponse()
                        .getStatus();
                fs.add(pool.submit(t));
            }
            int criados = 0;
            for (Future<Integer> f : fs) {
                if (f.get() == 201) {
                    criados++;
                }
            }
            assertEquals(n, criados);
            Integer distintos = jdbc.queryForObject(
                    "select count(distinct numero) from arquivo_versao", Integer.class);
            Integer total = jdbc.queryForObject("select count(*) from arquivo_versao", Integer.class);
            assertEquals(criados, total);
            assertEquals(total, distintos);
            assertEquals(3, jdbc.queryForObject("select max(numero) from arquivo_versao", Integer.class));
            assertEquals(1, jdbc.queryForObject("select count(*) from arquivo", Integer.class));
        } finally {
            pool.shutdownNow();
        }
    }
}
