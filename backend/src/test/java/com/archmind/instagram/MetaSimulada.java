package com.archmind.instagram;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

/** A Meta dos testes: nada sai para a internet. */
public class MetaSimulada implements MetaClient {

    public List<Conta> contas = new ArrayList<>(List.of(new Conta("ig-1", "@studio")));
    public boolean recusarLogin;
    public boolean fora;
    public boolean foraNaRenovacao;
    public boolean autorizacaoRecusadaNaBusca;
    public Instant vencimento = Instant.parse("2027-02-20T12:00:00Z");
    public Semana semana = new Semana(1000L, 80L, 30L);
    public Long seguidores = 5000L;
    public List<Publicacao> publicacoes =
            new ArrayList<>(List.of(new Publicacao("m-1", "Tour pela casa", "VIDEO", LocalDate.parse("2026-12-20"), 777)));
    /** Roda no meio da busca (depois de ler as semanas), para simular desconectar durante a atualização. */
    public Runnable aoBuscar;

    public final AtomicInteger chamadasDeBusca = new AtomicInteger();
    public final AtomicInteger renovacoes = new AtomicInteger();
    public String ultimoTokenUsado;

    public void reiniciar() {
        contas = new ArrayList<>(List.of(new Conta("ig-1", "@studio")));
        recusarLogin = false;
        fora = false;
        foraNaRenovacao = false;
        autorizacaoRecusadaNaBusca = false;
        vencimento = Instant.parse("2027-02-20T12:00:00Z");
        semana = new Semana(1000L, 80L, 30L);
        seguidores = 5000L;
        publicacoes = new ArrayList<>(
                List.of(new Publicacao("m-1", "Tour pela casa", "VIDEO", LocalDate.parse("2026-12-20"), 777)));
        aoBuscar = null;
        chamadasDeBusca.set(0);
        renovacoes.set(0);
        ultimoTokenUsado = null;
    }

    @Override
    public String urlDeLogin(String state) {
        return "https://meta.exemplo/login?state=" + state;
    }

    @Override
    public String trocarCode(String code) {
        if (recusarLogin) {
            throw new AutorizacaoRecusada("recusado");
        }
        return "curto-" + code;
    }

    @Override
    public String alongar(String token) {
        if (recusarLogin) {
            throw new AutorizacaoRecusada("recusado");
        }
        if (token.startsWith("longo-")) {
            if (foraNaRenovacao) {
                throw new Indisponivel("fora do ar");
            }
            renovacoes.incrementAndGet();
            return "longo-renovado-" + renovacoes.get();
        }
        return "longo-" + token;
    }

    @Override
    public Instant vencimento(String token) {
        return vencimento;
    }

    @Override
    public List<Conta> contas(String token) {
        return contas;
    }

    private void checar(String token) {
        ultimoTokenUsado = token;
        if (fora) {
            throw new Indisponivel("fora do ar");
        }
        if (autorizacaoRecusadaNaBusca) {
            throw new AutorizacaoRecusada("190");
        }
    }

    @Override
    public Semana semana(String conta, String token, LocalDate inicio, LocalDate fim) {
        chamadasDeBusca.incrementAndGet();
        checar(token);
        return semana;
    }

    @Override
    public Long seguidores(String conta, String token) {
        checar(token);
        if (aoBuscar != null) {
            aoBuscar.run();
        }
        return seguidores;
    }

    @Override
    public List<Publicacao> publicacoes(String conta, String token, LocalDate desde) {
        checar(token);
        return publicacoes;
    }

    static Instant daqui(long dias) {
        return Instant.parse("2026-12-30T15:00:00Z").plus(dias, ChronoUnit.DAYS);
    }
}
