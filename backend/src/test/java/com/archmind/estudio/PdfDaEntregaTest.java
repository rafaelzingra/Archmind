package com.archmind.estudio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class PdfDaEntregaTest {

    private static final String ENTREGA =
            """
            {"resumo": "Escritório de **2,5 × 3,0 m** (7,5 m²) & janela no fundo.",
             "observacao": "Pé-direito é suposição <conferir>.",
             "perguntas": ["Qual é o pé-direito?"],
             "secoes": [{"titulo": "Conferência", "texto": "Soma:\\n- 0,80 + 1,20 = 2,00 m\\n- altura ≥ 2,60 m\\nBase = largura − 2 × 18"}],
             "tabelas": [{"titulo": "Peças", "colunas": ["Peça", "Medida"], "linhas": [["Lateral", "2100 × 350"], ["Base", "774 × 350"]]}],
             "volumes": [
               {"nome": "Piso", "x": 0, "y": 0, "z": -0.1, "largura": 2.5, "profundidade": 3, "altura": 0.1, "cor": "#D9D9D9"},
               {"nome": "Fundo", "x": 0, "y": 3, "z": 0, "largura": 2.5, "profundidade": 0.15, "altura": 2.7, "cor": "#F4EFE6"},
               {"nome": "Esquerda", "x": -0.15, "y": 0, "z": 0, "largura": 0.15, "profundidade": 3.15, "altura": 2.7, "cor": "#EFE8DC"},
               {"nome": "Mesa", "x": 0, "y": 1, "z": 0.72, "largura": 0.7, "profundidade": 1.6, "altura": 0.04, "cor": "#A9744F"},
               {"nome": "Armário", "x": 1.9, "y": 0.9, "z": 0, "largura": 0.6, "profundidade": 2.1, "altura": 2.6, "cor": "#C9A27A"}],
             "desenho": {"legenda": "Planta sem escala",
               "svg": "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 500 400' width='500' height='400'><image href='http://127.0.0.1:1/x.png' width='9' height='9'/><rect x='20' y='20' width='460' height='360' fill='none' stroke='#333'/><text x='60' y='90' font-family='Arial, sans-serif' font-size='22'>Sala 4,00 × 5,00 m</text></svg>"}}
            """;

    private final JsonMapper json = JsonMapper.builder().build();

    private String texto(String entrega, String nome) throws Exception {
        byte[] pdf = PdfDaEntrega.gerar(
                "Casa Jatobá",
                Agente.DESIGN_3D,
                "Volume do escritório",
                json.readTree(entrega),
                json.readTree("{\"1\": \"CORRIGIR\"}"),
                LocalDate.of(2026, 12, 29));
        Files.write(Path.of("target", nome), pdf);
        try (PDDocument d = Loader.loadPDF(pdf)) {
            return new PDFTextStripper().getText(d).replaceAll("\\s+", " ");
        }
    }

    @Test
    void trazTudoOQueATelaMostra() throws Exception {
        String t = texto(ENTREGA, "entrega.pdf");
        for (String trecho : new String[] {
            "Design 3D, Casa Jatobá",
            "Volume do escritório",
            "2,5 × 3,0 m",
            "(7,5 m²) & janela",
            "altura ≥ 2,60 m",
            "largura − 2 × 18",
            "2100 × 350",
            "Planta sem escala",
            "é suposição <conferir>",
            "Qual é o pé-direito?"
        }) {
            assertTrue(t.contains(trecho), trecho + " não está em:\n" + t);
        }
        assertFalse(t.contains("**"));
        assertFalse(t.contains("só abre no Estúdio"));
    }

    @Test
    void desenhoQuebradoNaoImpedeOPdfEOsApontamentosTrazemADecisao() throws Exception {
        String t = texto(
                """
                {"resumo": "Li 1 prancha.", "desenho": {"svg": "<svg viewBox='0 0 1 1'><path></svg>", "legenda": "x"},
                 "achados": [{"n": 1, "titulo": "Janela sem peitoril", "texto": "Prancha 04.", "pagina": 2,
                              "arquivo": {"nome": "P04.pdf"}}]}
                """,
                "revisao.pdf");
        assertTrue(t.contains("só abre no Estúdio"), t);
        String svg = "{\"resumo\": \"x\", \"desenho\": {\"legenda\": \"y\", \"svg\": \"<svg xmlns='http://www.w3.org/2000/svg'"
                + " viewBox='0 0 9 9'><path d='isto não é um caminho'/></svg>\"}}";
        assertTrue(texto(svg, "quebrado.pdf").contains("só abre no Estúdio"));
        assertTrue(t.contains("P04.pdf, página 2. Vai para correção."), t);
    }

    @Test
    void traz3DComAsFotosEIgnoraOQueNaoEImagem() throws Exception {
        var imagem = new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(
                new java.awt.image.BufferedImage(12, 8, java.awt.image.BufferedImage.TYPE_INT_RGB), "jpg", imagem);
        String jpeg = java.util.Base64.getEncoder().encodeToString(imagem.toByteArray());
        String t = texto(
                "{\"resumo\": \"x\", \"cena\": {\"codigo\": \"nada\", \"fotos\": [{\"nome\": \"Mata - Entrada\", \"jpeg\": \""
                        + jpeg + "\"}, {\"nome\": \"Intrusa\", \"jpeg\": \"'/><b>\"}]}}",
                "cena.pdf");
        assertTrue(t.contains("Mata - Entrada"), t);
        assertFalse(t.contains("Intrusa"), t);
    }

    @Test
    void comEscolhaTrazAPropostaESoAsFotosDela() throws Exception {
        var imagem = new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(
                new java.awt.image.BufferedImage(12, 8, java.awt.image.BufferedImage.TYPE_INT_RGB), "jpg", imagem);
        String jpeg = java.util.Base64.getEncoder().encodeToString(imagem.toByteArray());
        String entrega = "{\"resumo\": \"x\", \"fase\": \"propostas\", \"propostas\": ["
                + "{\"id\": \"a\", \"nome\": \"Sala aberta\", \"ideia\": \"Derruba o balcão.\"},"
                + "{\"id\": \"b\", \"nome\": \"Sala em L\", \"ideia\": \"Mantém o balcão e cria um canto.\"}],"
                + " \"cena\": {\"codigo\": \"nada\", \"fotos\": ["
                + foto("Atual - Entrada", "atual", jpeg) + "," + foto("Sala aberta - Entrada", "a", jpeg) + ","
                + foto("Sala em L - Entrada", "b", jpeg) + "]}}";
        byte[] pdf = PdfDaEntrega.gerar(
                "Casa", Agente.DESIGN_3D, "3D", json.readTree(entrega), json.readTree("{}"), LocalDate.of(2026, 12, 29), "b");
        try (PDDocument d = Loader.loadPDF(pdf)) {
            String t = new PDFTextStripper().getText(d).replaceAll("\\s+", " ");
            assertTrue(t.contains("Proposta escolhida: Sala em L"), t);
            assertTrue(t.contains("Mantém o balcão e cria um canto."), t);
            assertTrue(t.contains("Sala em L - Entrada"), t);
            assertFalse(t.contains("Sala aberta - Entrada"), t);
            assertFalse(t.contains("Atual - Entrada"), t);
        }
    }

    private static String foto(String nome, String versao, String jpeg) {
        return "{\"nome\": \"" + nome + "\", \"versao\": \"" + versao + "\", \"jpeg\": \"" + jpeg + "\"}";
    }

    @Test
    void nomeDoArquivoSaiDoPedido() {
        assertEquals("Design 3D - Volume da sala.pdf", EntregaEmArquivo.nome(Agente.DESIGN_3D, "Volume da sala.\nCom luz"));
        assertEquals("Arquitetura - a b c.pdf", EntregaEmArquivo.nome(Agente.ARQUITETURA, "a/b: \"c\""));
        assertTrue(EntregaEmArquivo.nome(Agente.ARQUITETURA, "palavra ".repeat(40)).length() < 95);
        assertEquals("Arquitetura.pdf", EntregaEmArquivo.nome(Agente.ARQUITETURA, "..."));
    }
}
