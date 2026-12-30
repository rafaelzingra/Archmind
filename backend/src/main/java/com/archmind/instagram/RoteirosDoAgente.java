package com.archmind.instagram;

import java.text.Normalizer;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;
import tools.jackson.databind.JsonNode;

/** Confere os três roteiros que o agente de Instagram entrega, com os limites da tela de roteiros. */
public final class RoteirosDoAgente {

    public static final String PREFIXO_PEDIDO = "Sugerir roteiros para o Instagram";

    private static final int CENAS_MAXIMO = 12;

    private RoteirosDoAgente() {}

    /** Sem acento e em minúsculas, para comparar nomes. */
    static String normalizar(String s) {
        return Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
    }

    /** Nome inteiro, sem diferenciar maiúsculas e acentos, e sem pegar pedaço de outra palavra. */
    static boolean contem(String texto, String nome) {
        String n = normalizar(nome.trim());
        if (n.isEmpty()) {
            return false;
        }
        return Pattern.compile("(?<![\\p{L}\\p{N}])" + Pattern.quote(n) + "(?![\\p{L}\\p{N}])")
                .matcher(normalizar(texto))
                .find();
    }

    /** Erros por campo ("roteiros"); vazio quando está tudo certo. */
    public static Map<String, String> conferir(JsonNode r, List<String> proibidos) {
        Map<String, String> erros = new LinkedHashMap<>();
        JsonNode roteiros = r.path("roteiros");
        if (!roteiros.isArray() || roteiros.size() != 3) {
            erros.put("roteiros", "Entregue exatamente três roteiros");
            return erros;
        }
        for (JsonNode ro : roteiros) {
            String problema = roteiro(ro);
            if (problema != null) {
                erros.put("roteiros", problema);
                return erros;
            }
        }
        for (String texto : textos(r)) {
            if (texto.contains("R$")) {
                erros.put("roteiros", "Não cite valores em reais");
                return erros;
            }
            for (String p : proibidos) {
                if (contem(texto, p)) {
                    erros.put("roteiros", "Não cite nomes de cliente ou de projeto");
                    return erros;
                }
            }
        }
        return erros;
    }

    /** Todo texto livre da entrega que a arquiteta vai ler. */
    private static List<String> textos(JsonNode r) {
        java.util.ArrayList<String> t = new java.util.ArrayList<>();
        t.add(r.path("resumo").asString(""));
        t.add(r.path("observacao").asString(""));
        for (JsonNode ro : r.path("roteiros")) {
            t.add(ro.path("titulo").asString(""));
            t.add(ro.path("formato").asString(""));
            t.add(ro.path("motivo").asString(""));
            for (JsonNode c : ro.path("cenas")) {
                t.add(c.path("quando").asString(""));
                t.add(c.path("texto").asString(""));
            }
        }
        return t;
    }

    private static String roteiro(JsonNode ro) {
        if (!limite(ro.path("titulo"), 120) || !limite(ro.path("formato"), 60) || !limite(ro.path("motivo"), 500)) {
            return "Cada roteiro precisa de título (até 120), formato (até 60) e motivo (até 500 caracteres)";
        }
        JsonNode cenas = ro.path("cenas");
        if (!cenas.isArray() || cenas.isEmpty() || cenas.size() > CENAS_MAXIMO) {
            return "Cada roteiro precisa de 1 a 12 cenas";
        }
        for (JsonNode c : cenas) {
            if (!limite(c.path("quando"), 40) || !limite(c.path("texto"), 300)) {
                return "Cada cena precisa de tempo (até 40) e texto (até 300 caracteres)";
            }
        }
        return null;
    }

    private static boolean limite(JsonNode n, int max) {
        return n.isString() && !n.asString().isBlank() && n.asString().trim().length() <= max;
    }
}
