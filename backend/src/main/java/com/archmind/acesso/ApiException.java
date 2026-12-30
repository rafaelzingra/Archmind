package com.archmind.acesso;

import java.util.Map;
import org.springframework.http.HttpStatus;

public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String erro;
    private final Map<String, String> campos;
    private Map<String, Object> extras = Map.of();

    public ApiException(HttpStatus status, String erro) {
        this(status, erro, null);
    }

    public ApiException(HttpStatus status, String erro, Map<String, String> campos) {
        super(erro);
        this.status = status;
        this.erro = erro;
        this.campos = campos;
    }

    public static ApiException invalido(Map<String, String> campos) {
        return new ApiException(HttpStatus.BAD_REQUEST, "invalido", campos);
    }

    /** Campos a mais no corpo da resposta (por exemplo a lista do que falta configurar). */
    public ApiException com(String chave, Object valor) {
        extras = new java.util.LinkedHashMap<>(extras);
        extras.put(chave, valor);
        return this;
    }

    public HttpStatus status() {
        return status;
    }

    public Map<String, Object> corpo() {
        Map<String, Object> m = new java.util.LinkedHashMap<>();
        m.put("erro", erro);
        if (campos != null) {
            m.put("campos", campos);
        }
        m.putAll(extras);
        return m;
    }
}
