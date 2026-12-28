package com.archmind.arquivos;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Map;

/** O tipo vem sempre da extensão conferida no servidor, nunca do tipo declarado pela tela. */
public final class TiposDeArquivo {

    private static final Map<String, String> ABREM_NA_TELA =
            Map.of("pdf", "application/pdf", "png", "image/png", "jpg", "image/jpeg", "jpeg", "image/jpeg");

    private TiposDeArquivo() {}

    public static String extensao(String nome) {
        int i = nome.lastIndexOf('.');
        return i < 0 ? "" : nome.substring(i + 1).toLowerCase(Locale.ROOT);
    }

    public static boolean abreNaTela(String extensao) {
        return ABREM_NA_TELA.containsKey(extensao);
    }

    public static String contentType(String extensao) {
        return ABREM_NA_TELA.getOrDefault(extensao, "application/octet-stream");
    }

    public static String contentDisposition(String extensao, String nomeOriginal) {
        if (abreNaTela(extensao)) {
            return "inline";
        }
        return anexo(nomeOriginal);
    }

    public static String anexo(String nomeOriginal) {
        return "attachment; filename*=UTF-8''" + codificar(nomeOriginal);
    }

    /** Codificação de porcentagem do RFC 5987. */
    static String codificar(String nome) {
        StringBuilder sb = new StringBuilder();
        for (byte b : nome.getBytes(StandardCharsets.UTF_8)) {
            int c = b & 0xFF;
            boolean seguro = (c >= 'a' && c <= 'z')
                    || (c >= 'A' && c <= 'Z')
                    || (c >= '0' && c <= '9')
                    || "!#$&+-.^_`|~".indexOf(c) >= 0;
            if (seguro) {
                sb.append((char) c);
            } else {
                sb.append('%').append(String.format("%02X", c));
            }
        }
        return sb.toString();
    }
}
