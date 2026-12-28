package com.archmind.acesso;

import java.util.Map;
import org.springframework.http.HttpStatus;

public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String erro;
    private final Map<String, String> campos;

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

    public HttpStatus status() {
        return status;
    }

    public Map<String, Object> corpo() {
        if (campos == null) {
            return Map.of("erro", erro);
        }
        return Map.of("erro", erro, "campos", campos);
    }
}
