package com.archmind.instagram;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** O contato com a Meta. Uma implementação HTTP e uma simulada nos testes. */
public interface MetaClient {

    /** Uma conta profissional do Instagram achada nas Páginas de quem entrou. */
    record Conta(String id, String nome) {}

    /** Números da semana; o que a Meta recusou vem nulo. */
    record Semana(Long visualizacoes, Long interacoes, Long visitasPerfil) {}

    record Publicacao(String id, String titulo, String formato, LocalDate publicadaEm, long visualizacoes) {}

    /** A Meta não aceita o login ou o token (autorização recusada, código 190 ou equivalente). */
    class AutorizacaoRecusada extends RuntimeException {
        public AutorizacaoRecusada(String msg) {
            super(msg);
        }
    }

    /** A Meta fora do ar, lenta ou limitando as chamadas. */
    class Indisponivel extends RuntimeException {
        public Indisponivel(String msg) {
            super(msg);
        }
    }

    String urlDeLogin(String state);

    /** Troca o código do login por um token de curta duração. */
    String trocarCode(String code);

    /** Troca por um token de longa duração (60 dias). */
    String alongar(String token);

    Instant vencimento(String token);

    List<Conta> contas(String token);

    Semana semana(String conta, String token, LocalDate inicio, LocalDate fim);

    Long seguidores(String conta, String token);

    List<Publicacao> publicacoes(String conta, String token, LocalDate desde);
}
