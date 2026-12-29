package com.archmind.arquivos;

import java.io.IOException;
import java.io.InputStream;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.function.Supplier;

public class ArmazenamentoFalso implements Armazenamento {

    public record Link(String chave, Duration validade, String contentType, String contentDisposition) {}

    public final Map<String, byte[]> objetos = new ConcurrentHashMap<>();
    public final Map<String, String[]> cabecalhos = new ConcurrentHashMap<>();
    public final List<Link> links = new CopyOnWriteArrayList<>();
    public final List<String> apagados = new CopyOnWriteArrayList<>();

    @Override
    public void gravar(String chave, Supplier<InputStream> conteudo, long tamanho, String contentType, String contentDisposition) {
        try {
            objetos.put(chave, conteudo.get().readAllBytes());
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
        cabecalhos.put(chave, new String[] {contentType, contentDisposition});
    }

    @Override
    public void apagar(String chave) {
        objetos.remove(chave);
        cabecalhos.remove(chave);
        apagados.add(chave);
    }

    @Override
    public InputStream ler(String chave) {
        return new java.io.ByteArrayInputStream(objetos.get(chave));
    }

    @Override
    public String linkDeLeitura(String chave, Duration validade, String contentType, String contentDisposition) {
        links.add(new Link(chave, validade, contentType, contentDisposition));
        return "http://armazenamento.falso/" + chave + "?X-Amz-Expires=" + validade.toSeconds();
    }

    public void limpar() {
        objetos.clear();
        cabecalhos.clear();
        links.clear();
        apagados.clear();
    }
}
