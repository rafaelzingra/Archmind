package com.archmind.instagram;

import com.archmind.cotacoes.Hoje;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Chamadas à Graph API da Meta. A versão da API e os nomes das métricas ficam neste arquivo, nas constantes abaixo.
 * O token vai no cabeçalho Authorization; só a troca do código e a de longa duração o levam no corpo do POST.
 */
@Component
public class MetaClientHttp implements MetaClient {

    static final String VERSAO = "v23.0";
    static final String GRAPH = "https://graph.facebook.com/" + VERSAO;
    static final String DIALOGO = "https://www.facebook.com/" + VERSAO + "/dialog/oauth";
    /** Só leitura: insights da conta e lista das Páginas. */
    static final String PERMISSOES = "instagram_basic,instagram_manage_insights,pages_show_list,pages_read_engagement";

    static final String METRICA_VISUALIZACOES = "views";
    static final String METRICA_INTERACOES = "total_interactions";
    static final String METRICA_VISITAS = "profile_views";
    static final String METRICA_PUBLICACAO = "views";

    private static final Duration LIMITE = Duration.ofSeconds(10);
    private static final long MAXIMO = 999_999_999L;

    private final MetaConfig config;
    private final JsonMapper json;
    /** Criado no primeiro uso: quem não conecta a conta não abre nada de rede. */
    private volatile HttpClient http;

    public MetaClientHttp(MetaConfig config, JsonMapper json) {
        this.config = config;
        this.json = json;
    }

    @Override
    public String urlDeLogin(String state) {
        return DIALOGO + "?client_id=" + cod(config.appId()) + "&redirect_uri=" + cod(config.redirectUri())
                + "&state=" + cod(state) + "&response_type=code&scope=" + cod(PERMISSOES);
    }

    @Override
    public String trocarCode(String code) {
        Map<String, String> f = new LinkedHashMap<>();
        f.put("client_id", config.appId());
        f.put("client_secret", config.appSecret());
        f.put("redirect_uri", config.redirectUri());
        f.put("code", code);
        String token = post("/oauth/access_token", f).path("access_token").asString("");
        if (token.isEmpty()) {
            throw new AutorizacaoRecusada("Sem token na resposta");
        }
        return token;
    }

    @Override
    public String alongar(String token) {
        Map<String, String> f = new LinkedHashMap<>();
        f.put("grant_type", "fb_exchange_token");
        f.put("client_id", config.appId());
        f.put("client_secret", config.appSecret());
        f.put("fb_exchange_token", token);
        String novo = post("/oauth/access_token", f).path("access_token").asString("");
        if (novo.isEmpty()) {
            throw new AutorizacaoRecusada("Sem token na resposta");
        }
        return novo;
    }

    @Override
    public Instant vencimento(String token) {
        JsonNode d;
        try {
            d = get("/debug_token", Map.of("input_token", token), config.appId() + "|" + config.appSecret())
                    .path("data");
        } catch (Recusou e) {
            throw new AutorizacaoRecusada("Token inválido");
        }
        if (d.path("is_valid").isBoolean() && !d.path("is_valid").asBoolean()) {
            throw new AutorizacaoRecusada("Token inválido");
        }
        long ate = d.path("expires_at").asLong(0);
        return ate > 0 ? Instant.ofEpochSecond(ate) : Instant.now().plus(Duration.ofDays(60));
    }

    @Override
    public List<Conta> contas(String token) {
        JsonNode r;
        try {
            r = get(
                    "/me/accounts",
                    Map.of("fields", "id,name,instagram_business_account{id,username}", "limit", "100"),
                    token);
        } catch (Recusou e) {
            throw new AutorizacaoRecusada("A Meta recusou ler as contas");
        }
        List<Conta> contas = new ArrayList<>();
        for (JsonNode p : r.path("data")) {
            JsonNode ig = p.path("instagram_business_account");
            if (ig.isObject() && !ig.path("id").asString("").isEmpty()) {
                String usuario = ig.path("username").asString("");
                contas.add(new Conta(
                        ig.path("id").asString(),
                        usuario.isEmpty() ? p.path("name").asString("Conta") : "@" + usuario));
            }
        }
        return contas;
    }

    @Override
    public Semana semana(String conta, String token, LocalDate inicio, LocalDate fim) {
        long since = inicio.atStartOfDay(Hoje.FUSO).toEpochSecond();
        long until = Math.min(fim.plusDays(1).atStartOfDay(Hoje.FUSO).toEpochSecond(), Instant.now().getEpochSecond());
        return new Semana(
                metrica(conta, token, METRICA_VISUALIZACOES, since, until),
                metrica(conta, token, METRICA_INTERACOES, since, until),
                metrica(conta, token, METRICA_VISITAS, since, until));
    }

    /** O que a Meta recusa (que não seja a autorização) fica de fora, sem derrubar o resto. */
    private Long metrica(String conta, String token, String nome, long since, long until) {
        try {
            JsonNode r = get(
                    "/" + conta + "/insights",
                    Map.of(
                            "metric", nome,
                            "metric_type", "total_value",
                            "period", "day",
                            "since", String.valueOf(since),
                            "until", String.valueOf(until)),
                    token);
            JsonNode v = r.path("data").path(0).path("total_value").path("value");
            return v.isNumber() ? limitar(v.asLong()) : null;
        } catch (Recusou e) {
            return null;
        }
    }

    @Override
    public Long seguidores(String conta, String token) {
        try {
            JsonNode v = get("/" + conta, Map.of("fields", "followers_count"), token).path("followers_count");
            return v.isNumber() ? limitar(v.asLong()) : null;
        } catch (Recusou e) {
            return null;
        }
    }

    @Override
    public List<Publicacao> publicacoes(String conta, String token, LocalDate desde) {
        long since = desde.atStartOfDay(Hoje.FUSO).toEpochSecond();
        JsonNode r;
        try {
            r = get(
                    "/" + conta + "/media",
                    Map.of(
                            "fields", "id,caption,media_type,timestamp",
                            "since", String.valueOf(since),
                            "limit", "50"),
                    token);
        } catch (Recusou e) {
            return List.of();
        }
        List<Publicacao> lista = new ArrayList<>();
        for (JsonNode m : r.path("data")) {
            String id = m.path("id").asString("");
            String ts = m.path("timestamp").asString("");
            if (id.isEmpty() || ts.isEmpty()) {
                continue;
            }
            LocalDate dia;
            try {
                dia = OffsetDateTime.parse(ts.replaceAll("([+-]\\d\\d)(\\d\\d)$", "$1:$2"))
                        .atZoneSameInstant(Hoje.FUSO)
                        .toLocalDate();
            } catch (RuntimeException e) {
                continue;
            }
            long vis = 0;
            try {
                JsonNode i = get("/" + id + "/insights", Map.of("metric", METRICA_PUBLICACAO), token);
                vis = limitar(i.path("data").path(0).path("values").path(0).path("value").asLong(0));
            } catch (Recusou e) {
                // publicação sem insights (por exemplo, muito nova): fica com zero
            }
            lista.add(new Publicacao(id, titulo(m.path("caption").asString(""), dia), formato(m.path("media_type").asString("")), dia, vis));
        }
        return lista;
    }

    private static long limitar(long v) {
        return Math.max(0, Math.min(v, MAXIMO));
    }

    static String titulo(String legenda, LocalDate dia) {
        String primeira = legenda.strip().lines().findFirst().orElse("").strip();
        if (primeira.isEmpty()) {
            return "Publicação de " + String.format("%02d/%02d", dia.getDayOfMonth(), dia.getMonthValue());
        }
        return primeira.length() > 120 ? primeira.substring(0, 119) + "…" : primeira;
    }

    static String formato(String tipoDaMeta) {
        return switch (tipoDaMeta) {
            case "VIDEO" -> "VIDEO";
            case "CAROUSEL_ALBUM" -> "CARROSSEL";
            default -> "FOTO";
        };
    }

    /** A Meta recusou esta chamada por algo que não é a autorização nem indisponibilidade. */
    private static class Recusou extends RuntimeException {
        Recusou(String msg) {
            super(msg);
        }
    }

    private JsonNode get(String caminho, Map<String, String> params, String token) {
        StringBuilder q = new StringBuilder();
        for (Map.Entry<String, String> e : params.entrySet()) {
            q.append(q.isEmpty() ? '?' : '&').append(cod(e.getKey())).append('=').append(cod(e.getValue()));
        }
        HttpRequest.Builder req = HttpRequest.newBuilder(URI.create(GRAPH + caminho + q))
                .timeout(LIMITE)
                .header("Authorization", "Bearer " + token)
                .GET();
        return enviar(req.build());
    }

    private JsonNode post(String caminho, Map<String, String> form) {
        StringBuilder corpo = new StringBuilder();
        for (Map.Entry<String, String> e : form.entrySet()) {
            corpo.append(corpo.isEmpty() ? "" : "&").append(cod(e.getKey())).append('=').append(cod(e.getValue()));
        }
        HttpRequest req = HttpRequest.newBuilder(URI.create(GRAPH + caminho))
                .timeout(LIMITE)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(corpo.toString()))
                .build();
        try {
            return enviar(req);
        } catch (Recusou e) {
            throw new AutorizacaoRecusada("A Meta recusou");
        }
    }

    private JsonNode enviar(HttpRequest req) {
        HttpResponse<String> r;
        try {
            r = cliente().send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new Indisponivel("Interrompido");
        } catch (IOException e) {
            throw new Indisponivel("Sem resposta da Meta");
        }
        JsonNode corpo;
        try {
            corpo = json.readTree(r.body());
        } catch (RuntimeException e) {
            corpo = json.createObjectNode();
        }
        if (r.statusCode() / 100 == 2) {
            return corpo;
        }
        JsonNode erro = corpo.path("error");
        int codigo = erro.path("code").asInt(0);
        if (codigo == 190 || "OAuthException".equals(erro.path("type").asString("")) && codigo == 102) {
            throw new AutorizacaoRecusada("Autorização recusada");
        }
        if (r.statusCode() >= 500 || codigo == 1 || codigo == 2 || codigo == 4 || codigo == 17 || codigo == 32
                || codigo == 613 || r.statusCode() == 429) {
            throw new Indisponivel("A Meta não respondeu direito");
        }
        throw new Recusou("A Meta recusou a chamada");
    }

    private HttpClient cliente() {
        HttpClient h = http;
        if (h == null) {
            synchronized (this) {
                if (http == null) {
                    http = HttpClient.newBuilder().connectTimeout(LIMITE).build();
                }
                h = http;
            }
        }
        return h;
    }

    private static String cod(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8);
    }
}
