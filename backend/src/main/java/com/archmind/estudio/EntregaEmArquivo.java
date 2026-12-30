package com.archmind.estudio;

import com.archmind.arquivos.Armazenamento;
import com.archmind.arquivos.GuardaArquivos;
import com.archmind.cotacoes.Hoje;
import java.io.ByteArrayInputStream;
import java.time.OffsetDateTime;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Põe a entrega aprovada na aba Arquivos do projeto, em PDF. */
@Component
public class EntregaEmArquivo {

    public record Aprovada(UUID trabalho) {}

    private record Entrega(
            UUID escritorio,
            UUID usuario,
            UUID projeto,
            String projetoNome,
            Agente agente,
            String pedido,
            JsonNode resultado,
            JsonNode decisoes,
            String escolha,
            String cadernoChave) {}

    private static final Logger LOG = LoggerFactory.getLogger(EntregaEmArquivo.class);
    private static final int TITULO_MAXIMO = 70;

    private final JdbcTemplate jdbc;
    private final JsonMapper json;
    private final GuardaArquivos guarda;
    private final Armazenamento armazenamento;

    public EntregaEmArquivo(JdbcTemplate jdbc, JsonMapper json, GuardaArquivos guarda, Armazenamento armazenamento) {
        this.armazenamento = armazenamento;
        this.jdbc = jdbc;
        this.json = json;
        this.guarda = guarda;
    }

    /** Roda depois de a aprovação estar gravada: um defeito no PDF não pode desfazer a decisão dela. */
    @TransactionalEventListener
    public void aoAprovar(Aprovada a) {
        guardar(a.trabalho());
    }

    /** Ao ligar, completa o que foi aprovado antes de isto existir ou falhou na hora. Nada aqui impede o início. */
    @EventListener(ApplicationReadyEvent.class)
    public void completar() {
        try {
            jdbc.queryForList(
                            """
                            select t.id from trabalho_agente t
                            where t.estado = 'APROVADO' and t.resultado is not null and t.projeto_id is not null
                              and not exists (select 1 from arquivo_versao v where v.trabalho_id = t.id)
                            order by t.criado_em
                            """,
                            UUID.class)
                    .forEach(this::guardar);
        } catch (DataAccessException ex) {
            LOG.error("Não deu para procurar entregas aprovadas sem PDF", ex);
        }
    }

    private void guardar(UUID trabalho) {
        try {
            Entrega e = jdbc.queryForObject(
                    """
                    select t.escritorio_id, t.criado_por, t.projeto_id, p.nome, t.agente, t.pedido,
                           t.resultado::text as resultado, t.decisoes::text as decisoes, t.escolha, t.caderno_chave
                    from trabalho_agente t left join projeto p on p.id = t.projeto_id where t.id = ?
                    """,
                    (rs, n) -> new Entrega(
                            rs.getObject("escritorio_id", UUID.class),
                            rs.getObject("criado_por", UUID.class),
                            rs.getObject("projeto_id", UUID.class),
                            rs.getString("nome"),
                            Agente.de(rs.getString("agente")),
                            rs.getString("pedido"),
                            json.readTree(rs.getString("resultado")),
                            json.readTree(rs.getString("decisoes")),
                            rs.getString("escolha"),
                            rs.getString("caderno_chave")),
                    trabalho);
            if (e.projeto() == null) {
                return; // Trabalho do escritório (Instagram): não tem aba Arquivos
            }
            // O caderno que a arquiteta aprovou vale no lugar do PDF simples
            byte[] pdf = e.cadernoChave() != null
                    ? lerTudo(e.cadernoChave())
                    : PdfDaEntrega.gerar(
                            e.projetoNome(),
                            e.agente(),
                            e.pedido(),
                            e.resultado(),
                            e.decisoes(),
                            OffsetDateTime.now(Hoje.FUSO).toLocalDate(),
                            e.escolha());
            guarda.guardar(
                    e.escritorio(),
                    e.usuario(),
                    e.projeto(),
                    nome(e.agente(), e.pedido()),
                    () -> new ByteArrayInputStream(pdf),
                    pdf.length,
                    trabalho);
        } catch (Exception ex) {
            LOG.error("A entrega {} foi aprovada, mas o PDF não foi para os arquivos", trabalho, ex);
        }
    }

    private byte[] lerTudo(String chave) throws java.io.IOException {
        try (var in = armazenamento.ler(chave)) {
            return in.readAllBytes();
        }
    }

    /** "Design 3D - Volume da sala.pdf". O mesmo pedido aprovado de novo vira versão nova. */
    static String nome(Agente agente, String pedido) {
        String titulo = pedido.lines()
                .findFirst()
                .orElse("")
                .replaceAll("[<>:\"/\\\\|?*\\p{Cntrl}]", " ")
                .replaceAll("\\s+", " ")
                .strip();
        if (titulo.length() > TITULO_MAXIMO) {
            int corte = titulo.lastIndexOf(' ', TITULO_MAXIMO);
            titulo = titulo.substring(0, corte > 0 ? corte : TITULO_MAXIMO);
        }
        titulo = titulo.replaceAll("[\\s.,;]+$", "");
        return agente.titulo() + (titulo.isEmpty() ? "" : " - " + titulo) + ".pdf";
    }
}
