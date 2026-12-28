package com.archmind.financeiro;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.archmind.acesso.AcessoBase;
import com.archmind.arquivos.ArmazenamentoFalso;
import jakarta.servlet.http.Cookie;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

class NotaFiscalTest extends AcessoBase {

    private static final byte[] PDF = "%PDF-1.4\nconteudo".getBytes(StandardCharsets.UTF_8);

    @Autowired
    ArmazenamentoFalso falso;

    @BeforeEach
    void limparArmazenamento() {
        falso.limpar();
    }

    private String conta(Cookie c, String tipo, boolean baixada) throws Exception {
        MvcResult r = mvc.perform(postJson(
                        "/api/contas",
                        Map.of(
                                "tipo", tipo,
                                "descricao", "Entrada",
                                "valorCentavos", 150000,
                                "vencimento", "2027-01-10"),
                        c))
                .andExpect(status().isCreated())
                .andReturn();
        String id = json.readTree(r.getResponse().getContentAsString()).get(0).get("id").asString();
        if (baixada) {
            baixar(c, id, true).andExpect(status().isOk());
        }
        return id;
    }

    private org.springframework.test.web.servlet.ResultActions baixar(Cookie c, String id, boolean valor)
            throws Exception {
        return mvc.perform(patch("/api/contas/" + id)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"baixada\":" + valor + "}")
                .cookie(c));
    }

    private MockMultipartHttpServletRequestBuilder registro(String id, String numero, MockMultipartFile pdf, Cookie... c) {
        var req = multipart("/api/contas/" + id + "/nota");
        if (numero != null) {
            req.param("numero", numero);
        }
        if (pdf != null) {
            req.file(pdf);
        }
        return req.cookie(c);
    }

    private MockMultipartFile arquivo(String nome, byte[] bytes) {
        return new MockMultipartFile("pdf", nome, "application/qualquer", bytes);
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

    private int notas() {
        return jdbc.queryForObject("select count(*) from nota_fiscal", Integer.class);
    }

    @Test
    void registraSemPdfEAparecaNaLista() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = conta(c, "RECEBER", true);
        mvc.perform(registro(id, "  123  ", null, c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.numero").value("123"))
                .andExpect(jsonPath("$.temPdf").value(false))
                .andExpect(jsonPath("$.registradaEm").exists());
        mvc.perform(getCom("/api/contas", c))
                .andExpect(jsonPath("$[0].nota.numero").value("123"))
                .andExpect(jsonPath("$[0].nota.temPdf").value(false));
        mvc.perform(getCom("/api/contas/" + id + "/nota/pdf/link", c)).andExpect(status().isNotFound());
    }

    @Test
    void registraComPdfELinkTemporario() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = conta(c, "RECEBER", true);
        mvc.perform(registro(id, "NF-9", arquivo("nota.PDF", PDF), c))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.temPdf").value(true));
        assertEquals(1, falso.objetos.size());
        String chave = falso.objetos.keySet().iterator().next();
        assertTrue(chave.contains("/notas/" + id + "/"));
        assertEquals("application/pdf", falso.cabecalhos.get(chave)[0]);
        mvc.perform(getCom("/api/contas/" + id + "/nota/pdf/link", c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").exists());
        var link = falso.links.get(0);
        assertEquals(chave, link.chave());
        assertEquals(5 * 60, link.validade().toSeconds());
        assertEquals("inline", link.contentDisposition());
    }

    @Test
    void validaNumeroEArquivo() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = conta(c, "RECEBER", true);
        mvc.perform(registro(id, "   ", null, c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.numero").value("Informe o número da nota (até 30 caracteres)"));
        mvc.perform(registro(id, null, null, c)).andExpect(status().isBadRequest());
        mvc.perform(registro(id, "x".repeat(31), null, c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.numero").exists());
        mvc.perform(registro(id, "1", arquivo("nota.txt", PDF), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.pdf").value("Envie um arquivo PDF"));
        mvc.perform(registro(id, "1", arquivo("nota.pdf", "texto qualquer".getBytes(StandardCharsets.UTF_8)), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.pdf").value("Envie um arquivo PDF"));
        byte[] grande = new byte[50 * 1024 * 1024 + 1];
        System.arraycopy(PDF, 0, grande, 0, PDF.length);
        mvc.perform(registro(id, "1", arquivo("nota.pdf", grande), c))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.pdf").value("O PDF passa do limite"));
        assertEquals(0, notas());
        assertTrue(falso.objetos.isEmpty());
        mvc.perform(registro(id, "x".repeat(30), null, c)).andExpect(status().isCreated());
    }

    @Test
    void recusaContaQueNaoPodeTerNota() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(registro(conta(c, "PAGAR", true), "1", null, c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("nota_nao_permitida"));
        mvc.perform(registro(conta(c, "RECEBER", false), "1", null, c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("nota_nao_permitida"));
        String id = conta(c, "RECEBER", true);
        mvc.perform(registro(id, "1", null, c)).andExpect(status().isCreated());
        mvc.perform(registro(id, "2", arquivo("n.pdf", PDF), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("nota_nao_permitida"));
        assertEquals(1, notas());
        assertTrue(falso.objetos.isEmpty(), "PDF do registro recusado não fica no armazenamento");
        assertEquals(1, falso.apagados.size());
    }

    @Test
    void contaComNotaNaoDesfazBaixaNemExclui() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = conta(c, "RECEBER", true);
        mvc.perform(registro(id, "1", null, c)).andExpect(status().isCreated());
        baixar(c, id, false).andExpect(status().isConflict()).andExpect(jsonPath("$.erro").value("conta_com_nota"));
        mvc.perform(deleteCom("/api/contas/" + id, c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("conta_com_nota"));
        mvc.perform(getCom("/api/contas", c))
                .andExpect(jsonPath("$[0].baixada").value(true))
                .andExpect(jsonPath("$[0].nota.numero").value("1"));
        mvc.perform(deleteCom("/api/contas/" + id + "/nota", c)).andExpect(status().isNoContent());
        baixar(c, id, false).andExpect(status().isOk()).andExpect(jsonPath("$.baixada").value(false));
        mvc.perform(deleteCom("/api/contas/" + id, c)).andExpect(status().isNoContent());
    }

    @Test
    void desfazerApagaOPdfEMantemABaixa() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = conta(c, "RECEBER", true);
        mvc.perform(registro(id, "1", arquivo("n.pdf", PDF), c)).andExpect(status().isCreated());
        String chave = falso.objetos.keySet().iterator().next();
        mvc.perform(deleteCom("/api/contas/" + id + "/nota", c)).andExpect(status().isNoContent());
        assertTrue(falso.objetos.isEmpty());
        assertEquals(List.of(chave), falso.apagados);
        assertEquals(0, notas());
        mvc.perform(getCom("/api/contas", c))
                .andExpect(jsonPath("$[0].baixada").value(true))
                .andExpect(jsonPath("$[0].nota").doesNotExist());
        mvc.perform(deleteCom("/api/contas/" + id + "/nota", c)).andExpect(status().isNotFound());
        mvc.perform(registro(id, "2", null, c)).andExpect(status().isCreated());
    }

    @Test
    void falhaDoInsertApagaOPdfEnviado() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = conta(c, "RECEBER", true);
        // um gatilho faz o insert falhar depois do envio do PDF
        jdbc.execute(
                """
                create function falha_nota() returns trigger as $$
                begin raise exception 'falha forçada'; end $$ language plpgsql
                """);
        jdbc.execute("create trigger falha_nota before insert on nota_fiscal for each row execute function falha_nota()");
        try {
            mvc.perform(registro(id, "1", arquivo("n.pdf", PDF), c)).andExpect(status().is5xxServerError());
        } catch (Exception esperado) {
            // a exceção pode chegar até o teste, sem handler de erro genérico
        } finally {
            jdbc.execute("drop trigger falha_nota on nota_fiscal");
            jdbc.execute("drop function falha_nota()");
        }
        assertEquals(0, notas());
        assertTrue(falso.objetos.isEmpty());
        assertEquals(1, falso.apagados.size());
    }

    @Test
    void registrarEDesfazerBaixaConcorrentesNuncaDeixamNotaEmContaNaoBaixada() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        for (int i = 0; i < 8; i++) {
            String id = conta(c, "RECEBER", true);
            Callable<Integer> registrar =
                    () -> mvc.perform(registro(id, "1", null, c)).andReturn().getResponse().getStatus();
            Callable<Integer> desfazer =
                    () -> baixar(c, id, false).andReturn().getResponse().getStatus();
            try (var pool = Executors.newFixedThreadPool(2)) {
                for (var r : pool.invokeAll(List.of(registrar, desfazer))) {
                    int s = r.get();
                    assertTrue(s == 200 || s == 201 || s == 409, "status " + s);
                }
            }
            int semBaixaComNota = jdbc.queryForObject(
                    "select count(*) from conta c join nota_fiscal n on n.conta_id = c.id where c.baixa_em is null",
                    Integer.class);
            assertEquals(0, semBaixaComNota);
        }
    }

    @Test
    void outroEscritorioRecebe404() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = conta(c, "RECEBER", true);
        mvc.perform(registro(id, "1", arquivo("n.pdf", PDF), c)).andExpect(status().isCreated());
        Cookie outro = outroEscritorio();
        mvc.perform(registro(id, "1", null, outro)).andExpect(status().isNotFound());
        mvc.perform(deleteCom("/api/contas/" + id + "/nota", outro)).andExpect(status().isNotFound());
        mvc.perform(getCom("/api/contas/" + id + "/nota/pdf/link", outro)).andExpect(status().isNotFound());
        mvc.perform(registro("nao-e-uuid", "1", null, outro)).andExpect(status().isNotFound());
        mvc.perform(getCom("/api/contas", outro)).andExpect(jsonPath("$.length()").value(0));
        assertEquals(1, notas());
    }

    @Test
    void equipeRecebe403() throws Exception {
        Cookie c = criarContaTitular("ana@studio.com");
        String id = conta(c, "RECEBER", true);
        Cookie membro = criarMembro(c, "bia@studio.com", "EQUIPE");
        mvc.perform(registro(id, "1", null, membro)).andExpect(status().isForbidden());
        mvc.perform(delete("/api/contas/" + id + "/nota").cookie(membro)).andExpect(status().isForbidden());
        mvc.perform(getCom("/api/contas/" + id + "/nota/pdf/link", membro)).andExpect(status().isForbidden());
        assertFalse(notas() > 0);
    }
}
