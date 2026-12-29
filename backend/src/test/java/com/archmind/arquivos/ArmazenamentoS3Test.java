package com.archmind.arquivos;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.archmind.BaseDeTesteComDocker;
import java.io.ByteArrayInputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Path;
import java.time.Duration;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;
import org.testcontainers.utility.MountableFile;

/** Fala com um SeaweedFS de verdade: grava, assina e baixa o link, conferindo os cabeçalhos (R4). */
class ArmazenamentoS3Test extends BaseDeTesteComDocker {

    static GenericContainer<?> storage;
    static ArmazenamentoS3 s3;

    @BeforeAll
    static void subir() {
        verificarDocker(org.testcontainers.DockerClientFactory.instance().isDockerAvailable());
        storage = new GenericContainer<>("chrislusf/seaweedfs:4.59")
                .withCommand("server", "-s3", "-s3.config=/etc/seaweedfs/s3.json", "-dir=/data")
                .withCopyFileToContainer(
                        MountableFile.forHostPath(Path.of("..", "storage", "s3.json").toAbsolutePath()),
                        "/etc/seaweedfs/s3.json")
                .withExposedPorts(8333)
                .waitingFor(Wait.forListeningPort())
                .withStartupTimeout(Duration.ofMinutes(2));
        storage.start();
        String url = "http://" + storage.getHost() + ":" + storage.getMappedPort(8333);
        s3 = new ArmazenamentoS3(url, url, "archmind-arquivos", "archmind-dev", "archmind-dev-segredo", "us-east-1", false);
    }

    @AfterAll
    static void parar() {
        if (storage != null) {
            storage.stop();
        }
    }

    record Resposta(int statusCode, byte[] body, java.util.Map<String, String> headers) {}

    private Resposta baixar(String url) throws Exception {
        var con = (java.net.HttpURLConnection) URI.create(url).toURL().openConnection();
        int status = con.getResponseCode();
        byte[] corpo;
        try (var in = status < 400 ? con.getInputStream() : con.getErrorStream()) {
            corpo = in == null ? new byte[0] : in.readAllBytes();
        }
        java.util.Map<String, String> h = new java.util.HashMap<>();
        con.getHeaderFields().forEach((k, v) -> {
            if (k != null) {
                h.put(k.toLowerCase(), v.get(0));
            }
        });
        return new Resposta(status, corpo, h);
    }

    private void gravarEBaixar(String nome, String esperadoTipo, String esperadoDisp) throws Exception {
        String ext = TiposDeArquivo.extensao(nome);
        byte[] dados = ("conteudo de " + nome).getBytes();
        String chave = "esc/proj/" + java.util.UUID.randomUUID();
        s3.gravar(
                chave,
                () -> new ByteArrayInputStream(dados),
                dados.length,
                TiposDeArquivo.contentType(ext),
                TiposDeArquivo.contentDisposition(ext, nome));
        String link = s3.linkDeLeitura(
                chave,
                Duration.ofMinutes(5),
                TiposDeArquivo.contentType(ext),
                TiposDeArquivo.contentDisposition(ext, nome));
        assertTrue(link.contains("X-Amz-Expires=300"), link);
        Resposta r = baixar(link);
        assertEquals(200, r.statusCode());
        assertEquals(new String(dados), new String(r.body()));
        assertEquals(esperadoTipo, r.headers().getOrDefault("content-type", ""));
        assertEquals(null, r.headers().get("content-encoding"));
        assertEquals(esperadoDisp, r.headers().getOrDefault("content-disposition", ""));
    }

    @Test
    void apagarRemoveOObjetoEAceitaChaveInexistente() throws Exception {
        s3.garantirBucket();
        String chave = "esc/notas/" + java.util.UUID.randomUUID();
        s3.gravar(chave, () -> new ByteArrayInputStream("x".getBytes()), 1, "application/pdf", "inline");
        String link = s3.linkDeLeitura(chave, Duration.ofMinutes(5), "application/pdf", "inline");
        assertEquals(200, baixar(link).statusCode());
        s3.apagar(chave);
        assertEquals(404, baixar(link).statusCode());
        s3.apagar(chave);
    }

    @Test
    void pdfAbreInlineESvgBaixaComoAnexo() throws Exception {
        s3.garantirBucket();
        gravarEBaixar("planta.pdf", "application/pdf", "inline");
        gravarEBaixar("logo.svg", "application/octet-stream", "attachment; filename*=UTF-8''logo.svg");
    }

    @Test
    void baixarForcaAnexoMesmoEmArquivoGravadoComoInline() throws Exception {
        s3.garantirBucket();
        String chave = "esc/proj/" + java.util.UUID.randomUUID();
        s3.gravar(chave, () -> new ByteArrayInputStream(new byte[] {1}), 1, "application/pdf", "inline");
        String anexo = TiposDeArquivo.anexo("planta.pdf");
        Resposta r = baixar(s3.linkDeLeitura(chave, Duration.ofMinutes(5), "application/octet-stream", anexo));
        assertEquals(200, r.statusCode());
        assertEquals("application/octet-stream", r.headers().get("content-type"));
        assertEquals(anexo, r.headers().get("content-disposition"));
    }

    @Test
    void linkSemAssinaturaValidaNaoBaixa() throws Exception {
        s3.garantirBucket();
        String chave = "esc/proj/" + java.util.UUID.randomUUID();
        s3.gravar(chave, () -> new ByteArrayInputStream(new byte[] {1}), 1, "application/pdf", "inline");
        String link = s3.linkDeLeitura(chave, Duration.ofMinutes(5), "application/pdf", "inline");
        assertEquals(403, baixar(link.replace("X-Amz-Signature=", "X-Amz-Signature=0")).statusCode());
        assertEquals(403, baixar(link.substring(0, link.indexOf('?'))).statusCode());
    }
}
