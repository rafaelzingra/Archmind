package com.archmind.instagram;

import com.archmind.acesso.ApiException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** A conexão do escritório com a conta do Instagram: login, token colado, escolha, atualizar e desconectar. */
@Service
public class ConexaoInstagram {

    static final Duration STATE_VALE = Duration.ofMinutes(10);
    static final Duration INTERVALO_MANUAL = Duration.ofSeconds(60);

    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final MetaClient meta;
    private final MetaConfig config;
    private final CifraToken cifra;
    private final SincronizaInstagram sincroniza;
    private final JsonMapper json;
    private final SecureRandom azar = new SecureRandom();

    public ConexaoInstagram(
            JdbcTemplate jdbc,
            Clock clock,
            MetaClient meta,
            MetaConfig config,
            CifraToken cifra,
            SincronizaInstagram sincroniza,
            JsonMapper json) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.meta = meta;
        this.config = config;
        this.cifra = cifra;
        this.sincroniza = sincroniza;
        this.json = json;
    }

    private record Linha(
            String situacao,
            String conta,
            String usuario,
            OffsetDateTime atualizadaEm,
            String ultimoErro,
            String contasPendentes,
            OffsetDateTime ultimaManual,
            OffsetDateTime sincronizandoDesde) {}

    private Linha linha(UUID esc) {
        List<Linha> r = jdbc.query(
                """
                select situacao, conta_id, usuario, atualizada_em, ultimo_erro, contas_pendentes::text as pend,
                       ultima_manual_em, sincronizando_desde
                from instagram_conexao where escritorio_id = ?
                """,
                (rs, n) -> new Linha(
                        rs.getString("situacao"),
                        rs.getString("conta_id"),
                        rs.getString("usuario"),
                        rs.getObject("atualizada_em", OffsetDateTime.class),
                        rs.getString("ultimo_erro"),
                        rs.getString("pend"),
                        rs.getObject("ultima_manual_em", OffsetDateTime.class),
                        rs.getObject("sincronizando_desde", OffsetDateTime.class)),
                esc);
        return r.isEmpty() ? null : r.get(0);
    }

    /** O que a tela vê: nunca o token. */
    public Map<String, Object> ver(UUID esc) {
        Map<String, Object> m = new LinkedHashMap<>();
        if (!config.configurado()) {
            m.put("situacao", "NAO_CONFIGURADA");
            m.put("faltando", config.faltando());
        }
        Linha l = linha(esc);
        String situacao = l == null ? "DESCONECTADA" : l.situacao();
        if (!m.containsKey("situacao")) {
            m.put("situacao", situacao);
        }
        boolean comConta = l != null && ("CONECTADA".equals(situacao) || "VENCIDA".equals(situacao));
        m.put("conta", comConta ? l.usuario() : null);
        m.put(
                "atualizadaEm",
                l != null && l.atualizadaEm() != null
                        ? l.atualizadaEm().withOffsetSameInstant(ZoneOffset.UTC).toInstant().toString()
                        : null);
        m.put("ultimoErro", l == null ? null : l.ultimoErro());
        m.put("contas", l != null && "ESCOLHER".equals(situacao) ? contas(l.contasPendentes()) : List.of());
        return m;
    }

    private List<Map<String, Object>> contas(String pendentes) {
        List<Map<String, Object>> r = new ArrayList<>();
        if (pendentes != null) {
            for (JsonNode c : json.readTree(pendentes)) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", c.path("id").asString());
                m.put("nome", c.path("nome").asString());
                r.add(m);
            }
        }
        return r;
    }

    private void exigirConfigurado() {
        if (!config.configurado()) {
            throw new ApiException(HttpStatus.CONFLICT, "meta_nao_configurada").com("faltando", config.faltando());
        }
    }

    private static String hash(String state) {
        try {
            return HexFormat.of()
                    .formatHex(MessageDigest.getInstance("SHA-256").digest(state.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Cria o state (uso único, preso ao escritório) e devolve o endereço de login da Meta. */
    public String iniciar(UUID esc) {
        exigirConfigurado();
        byte[] b = new byte[32];
        azar.nextBytes(b);
        String state = Base64.getUrlEncoder().withoutPadding().encodeToString(b);
        OffsetDateTime agora = OffsetDateTime.now(clock);
        jdbc.update("delete from instagram_estado_login where expira_em < ?", agora);
        jdbc.update(
                "insert into instagram_estado_login (state_hash, escritorio_id, expira_em) values (?, ?, ?)",
                hash(state),
                esc,
                agora.plus(STATE_VALE));
        return meta.urlDeLogin(state);
    }

    /** O retorno do login. Devolve o endereço da tela, com o resultado. */
    public String retorno(String code, String state, String erroDaMeta) {
        UUID esc = state == null || state.isBlank() ? null : consumir(state);
        if (esc == null) {
            return destino("erro", "state");
        }
        if (!config.configurado()) {
            return destino("erro", "config");
        }
        if (code == null || code.isBlank() || erroDaMeta != null && !erroDaMeta.isBlank()) {
            return destino("erro", "recusado");
        }
        try {
            String token = meta.alongar(meta.trocarCode(code));
            return destino(guardar(esc, token), null);
        } catch (MetaClient.AutorizacaoRecusada e) {
            return destino("erro", "recusado");
        } catch (MetaClient.Indisponivel e) {
            return destino("erro", "meta");
        } catch (ApiException e) {
            return destino("erro", "sem_conta");
        }
    }

    private static String destino(String resultado, String motivo) {
        return "/instagram?conexao=" + resultado + (motivo == null ? "" : "&motivo=" + motivo);
    }

    private UUID consumir(String state) {
        List<UUID> r = jdbc.query(
                "delete from instagram_estado_login where state_hash = ? and expira_em >= ? returning escritorio_id",
                (rs, n) -> rs.getObject(1, UUID.class),
                hash(state),
                OffsetDateTime.now(clock));
        if (r.isEmpty()) {
            // Vencido: apaga também, para não ficar lixo
            jdbc.update("delete from instagram_estado_login where state_hash = ?", hash(state));
            return null;
        }
        return r.get(0);
    }

    /**
     * Guarda a conexão a partir de um token de longa duração. Devolve "ok" ou "escolher"; sem conta profissional,
     * 422 sem_conta.
     */
    private String guardar(UUID esc, String tokenLongo) {
        OffsetDateTime vence = OffsetDateTime.ofInstant(meta.vencimento(tokenLongo), ZoneOffset.UTC);
        List<MetaClient.Conta> contas = meta.contas(tokenLongo);
        if (contas.isEmpty()) {
            throw new ApiException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "sem_conta",
                    Map.of("token", "Esta conta não tem perfil profissional ligado a uma Página do Facebook"));
        }
        byte[] cifrado = cifra.cifrar(tokenLongo);
        OffsetDateTime agora = OffsetDateTime.now(clock);
        if (contas.size() == 1) {
            gravar(esc, "CONECTADA", contas.get(0), cifrado, vence, null, agora);
            try {
                sincroniza.sincronizar(esc);
            } catch (ApiException e) {
                // a conexão fica; o erro da busca aparece na tela e a próxima atualização tenta de novo
            }
            return "ok";
        }
        List<Map<String, String>> pendentes = new ArrayList<>();
        for (MetaClient.Conta c : contas) {
            pendentes.add(Map.of("id", c.id(), "nome", c.nome()));
        }
        gravar(esc, "ESCOLHER", null, cifrado, vence, json.writeValueAsString(pendentes), agora);
        return "escolher";
    }

    private void gravar(
            UUID esc,
            String situacao,
            MetaClient.Conta conta,
            byte[] token,
            OffsetDateTime vence,
            String pendentes,
            OffsetDateTime agora) {
        jdbc.update(
                """
                insert into instagram_conexao (escritorio_id, situacao, conta_id, usuario, token_cifrado, vence_em,
                                               contas_pendentes, criado_em)
                values (?, ?, ?, ?, ?, ?, ?::jsonb, ?)
                on conflict (escritorio_id) do update set situacao = excluded.situacao, conta_id = excluded.conta_id,
                    usuario = excluded.usuario, token_cifrado = excluded.token_cifrado, vence_em = excluded.vence_em,
                    contas_pendentes = excluded.contas_pendentes, ultimo_erro = null, sincronizando_desde = null
                """,
                esc,
                situacao,
                conta == null ? null : conta.id(),
                conta == null ? null : conta.nome(),
                token,
                vence,
                pendentes,
                agora);
    }

    public Map<String, Object> colarToken(UUID esc, String token) {
        exigirConfigurado();
        try {
            guardar(esc, meta.alongar(token.trim()));
        } catch (MetaClient.AutorizacaoRecusada e) {
            throw new ApiException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "token_invalido",
                    Map.of("token", "A Meta não aceitou este token. Confira se copiou inteiro e se ainda vale"));
        } catch (MetaClient.Indisponivel e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "meta_indisponivel");
        }
        return ver(esc);
    }

    public Map<String, Object> escolher(UUID esc, String id) {
        Linha l = linha(esc);
        if (l == null || !"ESCOLHER".equals(l.situacao())) {
            throw new ApiException(HttpStatus.CONFLICT, "estado_mudou");
        }
        Map<String, Object> escolhida = null;
        for (Map<String, Object> c : contas(l.contasPendentes())) {
            if (c.get("id").equals(id)) {
                escolhida = c;
            }
        }
        if (escolhida == null) {
            throw ApiException.invalido(Map.of("id", "Escolha uma das contas da lista"));
        }
        int n = jdbc.update(
                """
                update instagram_conexao set situacao = 'CONECTADA', conta_id = ?, usuario = ?,
                    contas_pendentes = null, ultimo_erro = null, sincronizando_desde = null
                where escritorio_id = ? and situacao = 'ESCOLHER'
                """,
                escolhida.get("id"),
                escolhida.get("nome"),
                esc);
        if (n == 0) {
            throw new ApiException(HttpStatus.CONFLICT, "estado_mudou");
        }
        try {
            sincroniza.sincronizar(esc);
        } catch (ApiException e) {
            // a conexão fica; o erro da busca aparece na tela
        }
        return ver(esc);
    }

    public void desconectar(UUID esc) {
        jdbc.update(
                """
                update instagram_conexao set situacao = 'DESCONECTADA', token_cifrado = null, vence_em = null,
                    contas_pendentes = null, sincronizando_desde = null, ultimo_erro = null
                where escritorio_id = ?
                """,
                esc);
    }

    public Map<String, Object> atualizar(UUID esc) {
        Linha l = linha(esc);
        if (!config.configurado() || l == null || !"CONECTADA".equals(l.situacao())) {
            throw new ApiException(
                    HttpStatus.CONFLICT, l != null && "VENCIDA".equals(l.situacao()) ? "conexao_vencida" : "nao_conectada");
        }
        OffsetDateTime agora = OffsetDateTime.now(clock);
        if (l.sincronizandoDesde() != null && l.sincronizandoDesde().isAfter(agora.minus(SincronizaInstagram.TRAVA))) {
            throw new ApiException(HttpStatus.CONFLICT, "atualizando");
        }
        int n = jdbc.update(
                """
                update instagram_conexao set ultima_manual_em = ?
                where escritorio_id = ? and (ultima_manual_em is null or ultima_manual_em < ?)
                """,
                agora,
                esc,
                agora.minus(INTERVALO_MANUAL));
        if (n == 0) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "aguarde");
        }
        sincroniza.sincronizar(esc);
        return ver(esc);
    }
}
