package com.archmind.estudio;

import com.openhtmltopdf.outputdevice.helper.BaseRendererBuilder.FSFontUseCase;
import com.openhtmltopdf.outputdevice.helper.BaseRendererBuilder.FontStyle;
import com.openhtmltopdf.pdfboxout.PdfRendererBuilder;
import com.openhtmltopdf.svgsupport.BatikSVGDrawer;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.StringReader;
import java.io.StringWriter;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.EnumSet;
import java.util.Locale;
import java.util.regex.Pattern;
import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.transform.OutputKeys;
import javax.xml.transform.TransformerFactory;
import javax.xml.transform.dom.DOMSource;
import javax.xml.transform.stream.StreamResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.w3c.dom.Element;
import org.xml.sax.InputSource;
import tools.jackson.databind.JsonNode;

/** A entrega como a tela mostra: resumo, 3D, desenho, seções, tabelas, apontamentos e observações. */
final class PdfDaEntrega {

    private static final Logger LOG = LoggerFactory.getLogger(PdfDaEntrega.class);
    private static final DateTimeFormatter DIA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final String ESTILO =
            """
            @page { size: A4; margin: 20mm 18mm 18mm;
              @bottom-right { content: counter(page) " de " counter(pages); font: 8pt Texto; color: #55615c; } }
            body { font: 10pt/1.45 Texto; color: #15201c; margin: 0; }
            h1 { font-size: 17pt; line-height: 1.25; margin: 0 0 4pt; }
            h2 { font-size: 12.5pt; margin: 16pt 0 5pt; page-break-after: avoid; }
            p, ul { margin: 0 0 6pt; }
            ul { padding-left: 14pt; }
            .apoio { color: #55615c; font-size: 9pt; }
            .pedido { border-left: 2pt solid #0b5a4a; padding-left: 8pt; margin: 10pt 0; }
            .figura { page-break-inside: avoid; margin: 12pt 0; text-align: center; }
            .figura img { width: 85mm; }
            .foto img { width: 150mm; }
            .caixa { page-break-inside: avoid; background: #eef1f0; padding: 8pt 10pt; margin: 14pt 0; }
            table { width: 100%; border-collapse: collapse; -fs-table-paginate: paginate; font-size: 9pt; }
            tr { page-break-inside: avoid; }
            th, td { border-bottom: 0.5pt solid #b9c4bf; padding: 4pt 6pt 4pt 0; text-align: left; vertical-align: top;
              word-wrap: break-word; }
            thead th { border-bottom: 1pt solid #15201c; }
            tbody th { font-weight: normal; }
            """;

    // Arquivo de verdade, e não de dentro do jar: só assim o desenho também usa a fonte
    private static final Path REGULAR = extrair("Regular");
    private static final Path NEGRITO = extrair("Bold");

    private static final Pattern BASE64 = Pattern.compile("[A-Za-z0-9+/]+={0,2}");

    private PdfDaEntrega() {}

    private static Path extrair(String peso) {
        try (InputStream f =
                PdfDaEntrega.class.getResourceAsStream("/fontes/LiberationSans-" + peso + ".ttf")) {
            Path arquivo = Files.createTempFile("archmind-fonte", ".ttf");
            arquivo.toFile().deleteOnExit();
            Files.copy(f, arquivo, StandardCopyOption.REPLACE_EXISTING);
            return arquivo;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    static byte[] gerar(
            String projeto, Agente agente, String pedido, JsonNode r, JsonNode decisoes, LocalDate aprovadaEm)
            throws IOException {
        return gerar(projeto, agente, pedido, r, decisoes, aprovadaEm, null);
    }

    /** `escolha`: id da proposta que ela escolheu, ou nulo. */
    static byte[] gerar(
            String projeto,
            Agente agente,
            String pedido,
            JsonNode r,
            JsonNode decisoes,
            LocalDate aprovadaEm,
            String escolha)
            throws IOException {
        String svg = desenho(r);
        try {
            return montar(html(projeto, agente, pedido, r, decisoes, aprovadaEm, svg, escolha));
        } catch (IOException | RuntimeException e) {
            if (svg.isEmpty()) {
                throw e;
            }
            LOG.warn("Desenho que o PDF não conseguiu mostrar", e);
            return montar(html(projeto, agente, pedido, r, decisoes, aprovadaEm, null, escolha));
        }
    }

    private static byte[] montar(String html) throws IOException {
        ByteArrayOutputStream saida = new ByteArrayOutputStream();
        try (BatikSVGDrawer svg = new BatikSVGDrawer()) {
            PdfRendererBuilder b = new PdfRendererBuilder();
            b.useSVGDrawer(svg);
            var usos = EnumSet.of(FSFontUseCase.DOCUMENT, FSFontUseCase.SVG);
            b.useFont(REGULAR.toFile(), "Texto", 400, FontStyle.NORMAL, true, usos);
            b.useFont(NEGRITO.toFile(), "Texto", 700, FontStyle.NORMAL, true, usos);
            // O texto vem de um agente: nada de fora entra no PDF, só a imagem do 3D, que vai embutida
            b.useUriResolver((base, uri) -> uri != null && uri.matches("(?s)data:image/(png|jpeg);base64,.*") ? uri : null);
            b.withHtmlContent(html, null);
            b.toStream(saida);
            // Desenho que falha só deixa um aviso e um espaço em branco: aqui vira erro, e o PDF sai sem ele
            Throwable[] falha = new Throwable[1];
            b.withDiagnosticConsumer(d -> falha[0] = d.getError() == null ? falha[0] : d.getError());
            b.run();
            if (falha[0] != null) {
                throw new IOException(falha[0]);
            }
        }
        return saida.toByteArray();
    }

    /** O SVG, se for XML válido; nulo se houver desenho e ele não puder ser mostrado; vazio se não houver. */
    private static String desenho(JsonNode r) {
        String svg = r.path("desenho").path("svg").asString("").strip();
        if (svg.isEmpty()) {
            return "";
        }
        try {
            DocumentBuilderFactory f = DocumentBuilderFactory.newInstance();
            f.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            f.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
            var leitor = f.newDocumentBuilder();
            leitor.setErrorHandler(null);
            var doc = leitor.parse(new InputSource(new StringReader(svg)));
            // O que chama algo de fora não pode ser desenhado e derrubaria o desenho inteiro
            var todos = doc.getElementsByTagName("*");
            for (int i = todos.getLength() - 1; i >= 0; i--) {
                Element e = (Element) todos.item(i);
                String destino = e.getAttribute("href") + e.getAttribute("xlink:href");
                boolean deFora = !destino.isEmpty() && !destino.startsWith("#") && !destino.startsWith("data:image/");
                if (deFora || e.getTagName().matches("(?i)script|foreignObject")) {
                    e.getParentNode().removeChild(e);
                }
            }
            // Mesma largura de letra do Arial, que os desenhos usam: o texto cai onde o agente calculou
            for (int i = 0; i < todos.getLength(); i++) {
                ((Element) todos.item(i)).removeAttribute("font-family");
            }
            doc.getDocumentElement().setAttribute("font-family", "Texto");
            comFolga(doc.getDocumentElement());
            StringWriter saida = new StringWriter();
            var escritor = TransformerFactory.newInstance().newTransformer();
            escritor.setOutputProperty(OutputKeys.OMIT_XML_DECLARATION, "yes");
            escritor.transform(new DOMSource(doc), new StreamResult(saida));
            return saida.toString();
        } catch (Exception e) {
            return null;
        }
    }

    private static String html(
            String projeto,
            Agente agente,
            String pedido,
            JsonNode r,
            JsonNode decisoes,
            LocalDate dia,
            String svg,
            String escolha)
            throws IOException {
        StringBuilder h = new StringBuilder("<html><head><title>")
                .append(limpo(agente.titulo() + ", " + projeto))
                .append("</title><style>")
                .append(ESTILO)
                .append("</style></head><body><h1>")
                .append(limpo(agente.titulo() + ", " + projeto))
                .append("</h1><p class='apoio'>")
                .append(limpo(agente.nome()))
                .append(". Aprovado. PDF gerado em ")
                .append(DIA.format(dia))
                .append(".</p><div class='pedido'><p class='apoio'>Pedido</p>");
        texto(h, pedido);
        h.append("</div>");
        texto(h, r.path("resumo").asString(""));
        JsonNode escolhida = escolha == null ? null : proposta(r, escolha);
        if (escolhida != null) {
            h.append("<div class='caixa'><p><b>Proposta escolhida: ")
                    .append(limpo(escolhida.path("nome").asString("")))
                    .append("</b></p>");
            texto(h, escolhida.path("ideia").asString(""));
            h.append("</div>");
        }
        for (JsonNode f : r.path("cena").path("fotos")) {
            String jpeg = f.path("jpeg").asString("");
            // Com proposta escolhida, só as fotos dela (e as de um 3D sem versões)
            boolean dela = escolhida == null || !f.path("versao").isString() || escolha.equals(f.path("versao").asString());
            if (dela && BASE64.matcher(jpeg).matches()) {
                h.append("<div class='figura foto'><img src='data:image/jpeg;base64,")
                        .append(jpeg)
                        .append("' alt=''/><p class='apoio'>")
                        .append(limpo(f.path("nome").asString("")))
                        .append("</p></div>");
            }
        }
        if (!r.path("volumes").isEmpty()) {
            h.append("<div class='figura'>");
            for (boolean deTras : new boolean[] {false, true}) {
                h.append("<img src='data:image/png;base64,")
                        .append(Base64.getEncoder()
                                .encodeToString(ImagemDosVolumes.png(r.get("volumes"), deTras)))
                        .append("' alt='Estudo de volume'/> ");
            }
            h.append("<p class='apoio'>Estudo de volume, visto da frente e de trás. No Estúdio, ele gira.</p></div>");
        }
        if (svg == null) {
            h.append("<p class='apoio'>O desenho desta entrega só abre no Estúdio.</p>");
        } else if (!svg.isEmpty()) {
            h.append("<div class='figura'>")
                    .append(comTamanho(svg))
                    .append("<p class='apoio'>")
                    .append(rico(r.path("desenho").path("legenda").asString("")))
                    .append("</p></div>");
        }
        for (JsonNode s : r.path("secoes")) {
            h.append("<h2>").append(limpo(s.path("titulo").asString(""))).append("</h2>");
            texto(h, s.path("texto").asString(""));
        }
        for (JsonNode t : r.path("tabelas")) {
            tabela(h, t);
        }
        if (!r.path("achados").isEmpty()) {
            h.append("<h2>Apontamentos</h2>");
            for (JsonNode a : r.get("achados")) {
                achado(h, a, decisoes.path(a.path("n").asString("")).asString(""));
            }
        }
        String observacao = r.path("observacao").asString("");
        if (!observacao.isBlank()) {
            h.append("<div class='caixa'><p><b>Observação do agente</b></p>");
            texto(h, observacao);
            h.append("</div>");
        }
        if (!r.path("perguntas").isEmpty()) {
            h.append("<div class='caixa'><p><b>O agente precisa saber</b></p><ul>");
            for (JsonNode p : r.get("perguntas")) {
                h.append("<li>").append(rico(p.asString(""))).append("</li>");
            }
            h.append("</ul></div>");
        }
        return h.append("</body></html>").toString();
    }

    private static JsonNode proposta(JsonNode r, String id) {
        for (JsonNode p : r.path("propostas")) {
            if (id.equals(p.path("id").asString(""))) {
                return p;
            }
        }
        return null;
    }

    private static void tabela(StringBuilder h, JsonNode t) {
        h.append("<h2>").append(limpo(t.path("titulo").asString(""))).append("</h2><table><thead><tr>");
        for (JsonNode c : t.path("colunas")) {
            h.append("<th>").append(rico(c.asString(""))).append("</th>");
        }
        h.append("</tr></thead><tbody>");
        for (JsonNode linha : t.path("linhas")) {
            h.append("<tr>");
            for (JsonNode c : linha) {
                h.append("<td>").append(rico(c.asString(""))).append("</td>");
            }
            h.append("</tr>");
        }
        h.append("</tbody></table>");
    }

    private static void achado(StringBuilder h, JsonNode a, String decisao) {
        h.append("<p><b>")
                .append(a.path("n").asString(""))
                .append(". ")
                .append(limpo(a.path("titulo").asString("")))
                .append("</b><br/>")
                .append(rico(a.path("texto").asString("")))
                .append("<br/><span class='apoio'>");
        String arquivo = a.path("arquivo").path("nome").asString("");
        if (!arquivo.isEmpty()) {
            h.append(limpo(arquivo)).append(", página ").append(a.path("pagina").asString("")).append(". ");
        }
        if (!decisao.isEmpty()) {
            h.append(EstudioController.CORRIGIR.equals(decisao) ? "Vai para correção." : "Não procede.");
        }
        h.append("</span></p>");
    }

    /** 4% a mais de cada lado: o agente às vezes escreve um pouco além da borda, e o texto sairia cortado. */
    private static void comFolga(Element svg) {
        String[] p = svg.getAttribute("viewBox").strip().split("[\\s,]+");
        if (p.length != 4) {
            return;
        }
        double largura = Double.parseDouble(p[2]);
        double altura = Double.parseDouble(p[3]);
        svg.setAttribute(
                "viewBox",
                String.format(
                        Locale.ROOT,
                        "%.2f %.2f %.2f %.2f",
                        Double.parseDouble(p[0]) - largura * 0.04,
                        Double.parseDouble(p[1]) - altura * 0.04,
                        largura * 1.08,
                        altura * 1.08));
    }

    /** O desenho ocupa a largura da página, sem passar da altura dela, na proporção do viewBox. */
    static String comTamanho(String svg) {
        var caixa = Pattern.compile(
                        "viewBox\\s*=\\s*[\"']\\s*[-\\d.eE]+[\\s,]+[-\\d.eE]+[\\s,]+([\\d.eE]+)[\\s,]+([\\d.eE]+)")
                .matcher(svg);
        double proporcao = caixa.find() ? Double.parseDouble(caixa.group(2)) / Double.parseDouble(caixa.group(1)) : 0.7;
        double largura = Math.min(174, 220 / proporcao);
        int fim = svg.indexOf('>');
        String abre = svg.substring(0, fim).replaceAll("\\s(width|height|style)\\s*=\\s*(\"[^\"]*\"|'[^']*')", "");
        String medida = String.format(Locale.ROOT, "width:%.1fmm;height:%.1fmm", largura, largura * proporcao);
        boolean fechado = abre.endsWith("/");
        return (fechado ? abre.substring(0, abre.length() - 1) : abre)
                + " style='" + medida + "'" + (fechado ? "/" : "") + svg.substring(fim);
    }

    /** Parágrafos, e "- " vira item de lista, como na tela. */
    private static void texto(StringBuilder h, String texto) {
        boolean lista = false;
        for (String l : texto.split("\\R+")) {
            if (l.isBlank()) {
                continue;
            }
            boolean item = l.stripLeading().startsWith("- ");
            if (item != lista) {
                h.append(item ? "<ul>" : "</ul>");
                lista = item;
            }
            h.append(item ? "<li>" : "<p>")
                    .append(rico(item ? l.stripLeading().substring(2) : l))
                    .append(item ? "</li>" : "</p>");
        }
        if (lista) {
            h.append("</ul>");
        }
    }

    private static String rico(String s) {
        return limpo(s).replaceAll("\\*\\*(.+?)\\*\\*", "<b>$1</b>");
    }

    /** Escapa e tira os caracteres que o XML não aceita. */
    private static String limpo(String s) {
        return s.replaceAll("[^\\x09\\x0A\\x0D\\x20-\\uD7FF\\uE000-\\uFFFD\\x{10000}-\\x{10FFFF}]", "")
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("'", "&#39;")
                .replace("\"", "&quot;");
    }
}
