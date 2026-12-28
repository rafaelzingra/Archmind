package com.archmind.acesso;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public final class Validacao {

    public static final int SENHA_MINIMA = 10;

    private Validacao() {}

    public static String normalizarEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    public static boolean emailValido(String email) {
        return email.length() <= 254 && email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+");
    }

    public static boolean vazio(String s) {
        return s == null || s.isBlank();
    }

    public static void exigirNome(Map<String, String> erros, String campo, String valor) {
        if (vazio(valor) || valor.length() > 200) {
            erros.put(campo, "Informe " + (campo.equals("escritorio") ? "o nome do escritório" : "seu nome"));
        }
    }

    public static void exigirEmail(Map<String, String> erros, String normalizado) {
        if (!emailValido(normalizado)) {
            erros.put("email", "Informe um e-mail válido");
        }
    }

    public static void exigirSenha(Map<String, String> erros, String senha) {
        if (senha == null || senha.length() < SENHA_MINIMA || senha.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            erros.put("senha", "A senha precisa ter de " + SENHA_MINIMA + " a 72 caracteres");
        }
    }

    public static Map<String, String> novo() {
        return new HashMap<>();
    }

    public static void falharSeHouver(Map<String, String> erros) {
        if (!erros.isEmpty()) {
            throw ApiException.invalido(erros);
        }
    }
}
