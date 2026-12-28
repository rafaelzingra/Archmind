package com.archmind.arquivos;

import java.io.InputStream;
import java.time.Duration;
import java.util.function.Supplier;

/** Armazenamento privado de objetos (S3). Atrás de interface para trocar por fake nos testes. */
public interface Armazenamento {

    /** O conteúdo vem de um fornecedor porque o envio assinado lê o fluxo duas vezes (hash e envio). */
    void gravar(String chave, Supplier<InputStream> conteudo, long tamanho, String contentType, String contentDisposition);

    /** Apaga o objeto; chave que não existe não é erro. */
    void apagar(String chave);

    /** Conteúdo do objeto. Quem chama fecha o fluxo. */
    InputStream ler(String chave);

    /** Link de leitura assinado, com o host público; os dois cabeçalhos de resposta entram na assinatura. */
    String linkDeLeitura(String chave, Duration validade, String contentType, String contentDisposition);
}
