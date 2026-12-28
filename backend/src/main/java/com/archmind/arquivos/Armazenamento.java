package com.archmind.arquivos;

import java.io.InputStream;
import java.time.Duration;

/** Armazenamento privado de objetos (S3). Atrás de interface para trocar por fake nos testes. */
public interface Armazenamento {

    void gravar(String chave, InputStream conteudo, long tamanho, String contentType, String contentDisposition);

    /** Link de leitura assinado, com o host público; os dois cabeçalhos de resposta entram na assinatura. */
    String linkDeLeitura(String chave, Duration validade, String contentType, String contentDisposition);
}
