package com.archmind.instagram;

import com.archmind.acesso.ApiException;
import com.archmind.cotacoes.Hoje;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/** Busca na Meta os números das quatro semanas, o seguidor de agora e as publicações dos últimos 28 dias. */
@Service
public class SincronizaInstagram {

    private static final org.slf4j.Logger LOG = org.slf4j.LoggerFactory.getLogger(SincronizaInstagram.class);
    static final Duration TRAVA = Duration.ofMinutes(5);
    static final int DIAS_DE_PUBLICACAO = 28;
    static final String ERRO_META = "Não foi possível atualizar agora";

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final Clock clock;
    private final MetaClient meta;
    private final CifraToken cifra;
    private final MetaConfig config;

    public SincronizaInstagram(
            JdbcTemplate jdbc,
            TransactionTemplate tx,
            Clock clock,
            MetaClient meta,
            CifraToken cifra,
            MetaConfig config) {
        this.jdbc = jdbc;
        this.tx = tx;
        this.clock = clock;
        this.meta = meta;
        this.cifra = cifra;
        this.config = config;
    }

    private record Pegou(String conta, byte[] token) {}

    /**
     * Atualiza a conta do escritório. Só uma por vez (trava de 5 minutos). Erros: 409 nao_conectada,
     * 409 conexao_vencida, 409 atualizando, 502 meta_indisponivel.
     */
    public void sincronizar(UUID esc) {
        if (!config.configurado()) {
            throw new ApiException(HttpStatus.CONFLICT, "nao_conectada");
        }
        Pegou p = pegarTrava(esc);
        String token;
        try {
            token = cifra.decifrar(p.token());
        } catch (RuntimeException e) {
            soltar(esc, p.conta(), "Não foi possível ler o token guardado");
            throw new ApiException(HttpStatus.CONFLICT, "nao_conectada");
        }
        LocalDate hoje = Hoje.de(clock);
        LocalDate atual = hoje.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        List<LocalDate> inicios = new ArrayList<>();
        List<MetaClient.Semana> semanas = new ArrayList<>();
        Long seguidores;
        List<MetaClient.Publicacao> pubs;
        try {
            token = renovarSeNecessario(esc, p.conta(), token);
            for (int i = 3; i >= 0; i--) {
                LocalDate ini = atual.minusWeeks(i);
                LocalDate fim = ini.plusDays(6).isAfter(hoje) ? hoje : ini.plusDays(6);
                inicios.add(ini);
                semanas.add(meta.semana(p.conta(), token, ini, fim));
            }
            seguidores = meta.seguidores(p.conta(), token);
            pubs = meta.publicacoes(p.conta(), token, hoje.minusDays(DIAS_DE_PUBLICACAO));
        } catch (MetaClient.AutorizacaoRecusada e) {
            venceu(esc, p.conta());
            throw new ApiException(HttpStatus.CONFLICT, "conexao_vencida");
        } catch (MetaClient.Indisponivel e) {
            soltar(esc, p.conta(), ERRO_META);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "meta_indisponivel");
        }
        gravar(esc, p.conta(), atual, inicios, semanas, seguidores, pubs);
    }

    /** Renova o token quando faltam 15 dias ou menos (R4); o novo vale daqui para frente. */
    private String renovarSeNecessario(UUID esc, String conta, String token) {
        OffsetDateTime vence = jdbc.queryForObject(
                "select vence_em from instagram_conexao where escritorio_id = ?", OffsetDateTime.class, esc);
        if (vence == null || vence.isAfter(OffsetDateTime.now(clock).plusDays(15))) {
            return token;
        }
        String novo;
        OffsetDateTime novoVence;
        try {
            novo = meta.alongar(token);
            novoVence = OffsetDateTime.ofInstant(meta.vencimento(novo), java.time.ZoneOffset.UTC);
        } catch (MetaClient.Indisponivel e) {
            // Meta fora do ar na renovação: segue com o token atual enquanto ele valer; a próxima rodada tenta de novo
            if (!vence.isAfter(OffsetDateTime.now(clock))) {
                throw e;
            }
            LOG.warn("Renovação do token do Instagram adiada: Meta indisponível");
            return token;
        }
        jdbc.update(
                "update instagram_conexao set token_cifrado = ?, vence_em = ? where escritorio_id = ? and conta_id = ?"
                        + " and situacao = 'CONECTADA'",
                cifra.cifrar(novo),
                novoVence,
                esc,
                conta);
        return novo;
    }

    private Pegou pegarTrava(UUID esc) {
        OffsetDateTime agora = OffsetDateTime.now(clock);
        List<Pegou> r = jdbc.query(
                """
                update instagram_conexao set sincronizando_desde = ?
                where escritorio_id = ? and situacao = 'CONECTADA' and token_cifrado is not null
                  and (sincronizando_desde is null or sincronizando_desde < ?)
                returning conta_id, token_cifrado
                """,
                (rs, n) -> new Pegou(rs.getString("conta_id"), rs.getBytes("token_cifrado")),
                agora,
                esc,
                agora.minus(TRAVA));
        if (!r.isEmpty()) {
            return r.get(0);
        }
        List<String> s = jdbc.query(
                "select situacao from instagram_conexao where escritorio_id = ?",
                (rs, n) -> rs.getString(1),
                esc);
        if (!s.isEmpty() && "VENCIDA".equals(s.get(0))) {
            throw new ApiException(HttpStatus.CONFLICT, "conexao_vencida");
        }
        if (!s.isEmpty() && "CONECTADA".equals(s.get(0))) {
            throw new ApiException(HttpStatus.CONFLICT, "atualizando");
        }
        throw new ApiException(HttpStatus.CONFLICT, "nao_conectada");
    }

    private void soltar(UUID esc, String conta, String erro) {
        jdbc.update(
                "update instagram_conexao set sincronizando_desde = null, ultimo_erro = ?"
                        + " where escritorio_id = ? and conta_id = ?",
                erro,
                esc,
                conta);
    }

    private void venceu(UUID esc, String conta) {
        jdbc.update(
                """
                update instagram_conexao set situacao = 'VENCIDA', sincronizando_desde = null, ultimo_erro = ?
                where escritorio_id = ? and conta_id = ? and situacao = 'CONECTADA'
                """,
                "A Meta recusou o acesso. Conecte de novo",
                esc,
                conta);
    }

    private void gravar(
            UUID esc,
            String conta,
            LocalDate atual,
            List<LocalDate> inicios,
            List<MetaClient.Semana> semanas,
            Long seguidores,
            List<MetaClient.Publicacao> pubs) {
        tx.executeWithoutResult(s -> {
            List<String> estado = jdbc.query(
                    "select situacao || '/' || coalesce(conta_id, '') from instagram_conexao"
                            + " where escritorio_id = ? for update",
                    (rs, n) -> rs.getString(1),
                    esc);
            // Desconectou ou trocou de conta durante a busca: o resultado é da conta antiga e se descarta
            if (estado.isEmpty() || !estado.get(0).equals("CONECTADA/" + conta)) {
                return;
            }
            OffsetDateTime agora = OffsetDateTime.now(clock);
            for (int i = 0; i < inicios.size(); i++) {
                MetaClient.Semana sem = semanas.get(i);
                Long seg = inicios.get(i).equals(atual) ? seguidores : null;
                if (sem.visualizacoes() == null
                        && sem.interacoes() == null
                        && sem.visitasPerfil() == null
                        && seg == null) {
                    continue;
                }
                jdbc.update(
                        """
                        insert into instagram_semana (id, escritorio_id, inicio, visualizacoes, seguidores, interacoes,
                                                      visitas_perfil, fonte, criado_em)
                        values (?, ?, ?, ?, ?, ?, ?, 'API', ?)
                        on conflict (escritorio_id, inicio, fonte) do update set
                            visualizacoes = coalesce(excluded.visualizacoes, instagram_semana.visualizacoes),
                            seguidores = coalesce(excluded.seguidores, instagram_semana.seguidores),
                            interacoes = coalesce(excluded.interacoes, instagram_semana.interacoes),
                            visitas_perfil = coalesce(excluded.visitas_perfil, instagram_semana.visitas_perfil)
                        """,
                        UUID.randomUUID(),
                        esc,
                        inicios.get(i),
                        sem.visualizacoes(),
                        seg,
                        sem.interacoes(),
                        sem.visitasPerfil(),
                        agora);
            }
            for (MetaClient.Publicacao p : pubs) {
                jdbc.update(
                        """
                        insert into instagram_publicacao (id, escritorio_id, titulo, formato, publicada_em,
                                                          visualizacoes, fonte, externo_id, criado_em)
                        values (?, ?, ?, ?, ?, ?, 'API', ?, ?)
                        on conflict (escritorio_id, externo_id) do update set titulo = excluded.titulo,
                            formato = excluded.formato, publicada_em = excluded.publicada_em,
                            visualizacoes = excluded.visualizacoes
                        """,
                        UUID.randomUUID(),
                        esc,
                        p.titulo(),
                        p.formato(),
                        p.publicadaEm(),
                        p.visualizacoes(),
                        p.id(),
                        agora);
            }
            jdbc.update(
                    "update instagram_conexao set atualizada_em = ?, ultimo_erro = null, sincronizando_desde = null"
                            + " where escritorio_id = ?",
                    agora,
                    esc);
        });
        // Se descartou, ainda solta a trava que este ciclo pegou (só se a conexão segue na mesma conta)
        jdbc.update(
                "update instagram_conexao set sincronizando_desde = null where escritorio_id = ? and conta_id = ?",
                esc,
                conta);
    }
}
