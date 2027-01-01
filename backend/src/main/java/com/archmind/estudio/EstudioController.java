package com.archmind.estudio;

import com.archmind.acesso.ApiException;
import com.archmind.acesso.UsuarioLogado;
import com.archmind.acesso.Validacao;
import com.archmind.arquivos.Armazenamento;
import com.archmind.arquivos.TiposDeArquivo;
import com.archmind.cotacoes.Hoje;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Lado da arquiteta: pede, acompanha, confere, aprova e devolve. */
@RestController
public class EstudioController {

    public record NovoTrabalho(String agente, String projetoId, String pedido) {}

    public record Devolucao(String comentario, Boolean propostas) {}

    /** Sem "seguir", vale o padrão: o próximo agente começa, a não ser que já tenha sido chamado. */
    public record Aprovacao(Boolean seguir, String comentario, String escolha) {}

    public record Decisao(Integer achado, String decisao) {}

    private static final Logger LOG = LoggerFactory.getLogger(EstudioController.class);

    static final int TEXTO_MAXIMO = 4000;
    static final int TITULO_NO_PEDIDO = 200;
    public static final Duration SINAL_VALIDO = Duration.ofSeconds(60);
    static final String CORRIGIR = "CORRIGIR";
    static final String NAO_PROCEDE = "NAO_PROCEDE";

    private static final String SELECT =
            """
            select t.id, t.agente, t.pedido, t.estado, t.rodada, t.comentario, t.passo, t.erro, t.criado_em,
                   t.resultado is not null as tem_resultado, p.id as p_id, p.nome as p_nome%s
            from trabalho_agente t left join projeto p on p.id = t.projeto_id
            """;

    /** A lista é consultada a cada poucos segundos e não leva as entregas, que têm o 3D inteiro. */
    private static final String LISTA = SELECT.formatted("");

    private static final String COMPLETO =
            SELECT.formatted(", t.resultado::text as resultado, t.decisoes::text as decisoes, t.escolha");

    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final Armazenamento armazenamento;
    private final JsonMapper json;
    private final ApplicationEventPublisher eventos;
    private final com.archmind.projetos.ProjetoServico projetos;

    public EstudioController(JdbcTemplate jdbc, Clock clock, Armazenamento armazenamento, JsonMapper json, ApplicationEventPublisher eventos, com.archmind.projetos.ProjetoServico projetos) {
        this.projetos = projetos;
        this.jdbc = jdbc;
        this.clock = clock;
        this.armazenamento = armazenamento;
        this.json = json;
        this.eventos = eventos;
    }

    static final String TITULO_SEM_CONTEUDO = "Sugestão de roteiros para o Instagram";

    /** O trabalho do Instagram é conferido só pelo titular: para a equipe vão o estado e nada do conteúdo. */
    private static boolean oculto(String agente, boolean titular) {
        return !titular && Agente.INSTAGRAM.id().equals(agente);
    }

    private Map<String, Object> resumo(java.sql.ResultSet rs, boolean titular) throws java.sql.SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        boolean oculto = oculto(rs.getString("agente"), titular);
        m.put("id", rs.getObject("id", UUID.class));
        m.put("agente", rs.getString("agente"));
        m.put("titulo", oculto ? TITULO_SEM_CONTEUDO : rs.getString("pedido"));
        m.put("estado", rs.getString("estado"));
        m.put("passo", rs.getString("passo"));
        m.put("erro", rs.getString("erro"));
        m.put("temResultado", !oculto && rs.getBoolean("tem_resultado"));
        UUID projeto = rs.getObject("p_id", UUID.class);
        m.put("projeto", projeto == null ? null : Map.of("id", projeto, "nome", rs.getString("p_nome")));
        return m;
    }

    private Map<String, Object> completo(java.sql.ResultSet rs, boolean titular) throws java.sql.SQLException {
        Map<String, Object> m = resumo(rs, titular);
        boolean oculto = oculto(rs.getString("agente"), titular);
        m.put("rodada", rs.getInt("rodada"));
        m.put("comentario", oculto ? null : rs.getString("comentario"));
        String resultado = rs.getString("resultado");
        m.put("resultado", oculto || resultado == null ? null : json.readTree(resultado));
        m.put("decisoes", oculto ? json.createObjectNode() : json.readTree(rs.getString("decisoes")));
        m.put("escolha", oculto ? null : rs.getString("escolha"));
        return m;
    }

    private static boolean titular(UsuarioLogado u) {
        return "TITULAR".equals(u.papel());
    }

    private static UUID uuidOu404(String id, String erro) {
        try {
            return UUID.fromString(id);
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new ApiException(HttpStatus.NOT_FOUND, erro);
        }
    }

    private Map<String, Object> buscar(UUID id, UUID escritorio, boolean travar) {
        return buscar(id, escritorio, travar, true);
    }

    private Map<String, Object> buscar(UUID id, UUID escritorio, boolean travar, boolean titular) {
        return jdbc
                .query(
                        COMPLETO + " where t.id = ? and t.escritorio_id = ?" + (travar ? " for update of t" : ""),
                        (rs, n) -> completo(rs, titular),
                        id,
                        escritorio)
                .stream()
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "trabalho_nao_encontrado"));
    }

    /** Trava a linha e confere o estado, para dois cliques seguidos não valerem duas vezes. */
    private Map<String, Object> exigir(String id, UsuarioLogado u, String... estados) {
        Map<String, Object> t = buscar(uuidOu404(id, "trabalho_nao_encontrado"), u.escritorioId(), true, false);
        // projeto arquivado e so leitura: nada escreve nele, nem volta agente a trabalhar (R4)
        if (t.get("projeto") instanceof Map<?, ?> p) {
            projetos.exigirAtivo((UUID) p.get("id"), u.escritorioId(), null);
        }
        if (Agente.INSTAGRAM.id().equals(t.get("agente"))) {
            // A tela Instagram decide; o "tentar" daqui reativaria um FALHOU e furaria o pedido único
            throw new ApiException(HttpStatus.CONFLICT, "use_instagram");
        }
        if (!List.of(estados).contains(t.get("estado"))) {
            throw new ApiException(HttpStatus.CONFLICT, "estado_mudou");
        }
        return t;
    }

    /**
     * Para parar e excluir: trava a linha e, no trabalho do Instagram, só o titular passa (403 antes de qualquer
     * outra coisa, sem conteúdo na resposta). Trabalho de outro escritório é 404.
     */
    private Map<String, Object> exigirParaParar(String id, UsuarioLogado u) {
        Map<String, Object> t = buscar(uuidOu404(id, "trabalho_nao_encontrado"), u.escritorioId(), true, titular(u));
        if (Agente.INSTAGRAM.id().equals(t.get("agente")) && !titular(u)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "sem_permissao");
        }
        if (t.get("projeto") instanceof Map<?, ?> p) {
            projetos.exigirAtivo((UUID) p.get("id"), u.escritorioId(), null);
        }
        return t;
    }

    private static boolean andando(Object estado) {
        return "ANDANDO".equals(estado) || "DEVOLVIDO".equals(estado);
    }

    /** Apaga do armazenamento depois do commit; falha ao apagar só vai ao log. */
    private void apagarDepois(String... chaves) {
        Runnable apagar = () -> {
            for (String chave : chaves) {
                if (chave == null) {
                    continue;
                }
                try {
                    armazenamento.apagar(chave);
                } catch (RuntimeException e) {
                    LOG.warn("Não consegui apagar {} do armazenamento", chave, e);
                }
            }
        };
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    apagar.run();
                }
            });
        } else {
            apagar.run();
        }
    }

    private String[] cadernos(Object id) {
        return jdbc.queryForObject(
                "select caderno_chave, caderno_pendente_chave from trabalho_agente where id = ?",
                (rs, n) -> new String[] {rs.getString(1), rs.getString(2)},
                id);
    }

    private static String texto(String valor, String campo, String mensagem) {
        String limpo = valor == null ? "" : valor.trim();
        if (limpo.isEmpty() || limpo.length() > TEXTO_MAXIMO) {
            throw ApiException.invalido(Map.of(campo, mensagem));
        }
        return limpo;
    }

    @GetMapping("/api/estudio")
    public Map<String, Object> listar(@AuthenticationPrincipal UsuarioLogado u) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put(
                "trabalhos",
                jdbc.query(
                        LISTA + " where t.escritorio_id = ? and not (t.estado = 'PRONTO' and p.arquivado_em is not null)"
                                + " order by t.criado_em desc, t.id",
                        (rs, n) -> resumo(rs, titular(u)),
                        u.escritorioId()));
        r.put("sugestoes", sugestoes(u.escritorioId()));
        List<OffsetDateTime> sinal =
                jdbc.query("select visto_em from estudio_sinal", (rs, n) -> rs.getObject(1, OffsetDateTime.class));
        r.put(
                "ligado",
                !sinal.isEmpty() && sinal.get(0).isAfter(OffsetDateTime.now(clock).minus(SINAL_VALIDO)));
        return r;
    }

    /** Hora de cada agente: projeto na etapa dele em que ele ainda não trabalhou. O revisor também precisa de PDF. */
    private Map<String, Object> sugestoes(UUID escritorio) {
        Map<String, Object> saida = new LinkedHashMap<>();
        for (Agente a : Agente.values()) {
            if (a.etapas().isEmpty()) {
                continue;
            }
            String marcas = String.join(", ", a.etapas().stream().map(e -> "?").toList());
            List<Object> args = new ArrayList<>(List.of(escritorio));
            args.addAll(a.etapas());
            args.add(a.id());
            String pdf = a == Agente.REVISAO
                    ? " and exists (select 1 from arquivo q join arquivo_versao v on v.arquivo_id = q.id"
                            + " where q.projeto_id = p.id and v.extensao = 'pdf' and v.entrega_agente is null)"
                    : "";
            jdbc.query(
                    "select p.id, p.nome, p.etapa from projeto p where p.escritorio_id = ? and p.arquivado_em is null and p.etapa in (" + marcas
                            + ") and not exists (select 1 from trabalho_agente t where t.projeto_id = p.id"
                            + " and t.agente = ?)" + pdf + " order by p.prazo, p.nome limit 1",
                    rs -> {
                        saida.put(
                                a.id(),
                                Map.of(
                                        "projetoId", rs.getObject("id", UUID.class),
                                        "projeto", rs.getString("nome"),
                                        "etapa", rs.getString("etapa")));
                    },
                    args.toArray());
        }
        return saida;
    }

    @GetMapping("/api/estudio/trabalhos/{id}")
    public Map<String, Object> abrir(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        Map<String, Object> t = buscar(uuidOu404(id, "trabalho_nao_encontrado"), u.escritorioId(), false, titular(u));
        Agente proximo = Agente.de((String) t.get("agente")).proximo();
        if (proximo != null && "PRONTO".equals(t.get("estado"))) {
            t.put("proximo", Map.of("agente", proximo.id(), "jaPedido", jaPedido(t, proximo)));
        }
        return t;
    }

    /** Ela já chamou o próximo agente neste projeto depois deste trabalho, sem esperar a aprovação. */
    private boolean jaPedido(Map<String, Object> t, Agente proximo) {
        return jdbc.queryForObject(
                """
                select exists (select 1 from trabalho_agente n join trabalho_agente t on t.projeto_id = n.projeto_id
                               where t.id = ? and n.agente = ? and n.criado_em > t.criado_em)
                """,
                Boolean.class,
                t.get("id"),
                proximo.id());
    }

    /** Põe o trabalho na fila do agente. Devolve falso quando o projeto não é deste escritório. */
    private boolean criar(UUID id, UsuarioLogado u, UUID projeto, String agente, String pedido, String instrucoes) {
        return jdbc.update(
                        """
                        insert into trabalho_agente
                               (id, escritorio_id, projeto_id, agente, pedido, instrucoes, passo, criado_por, criado_em)
                        select ?, p.escritorio_id, p.id, ?, ?, ?, 'Lendo os dados do projeto', ?, ?
                        from projeto p where p.id = ? and p.escritorio_id = ?
                        """,
                        id,
                        agente,
                        pedido,
                        instrucoes,
                        u.id(),
                        OffsetDateTime.now(clock),
                        projeto,
                        u.escritorioId())
                == 1;
    }

    @Transactional
    @PostMapping(value = "/api/estudio/trabalhos", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> pedir(
            @AuthenticationPrincipal UsuarioLogado u, @RequestBody NovoTrabalho corpo) {
        Map<String, String> erros = Validacao.novo();
        if (Agente.de(corpo.agente()) == null || Agente.de(corpo.agente()).semProjeto()) {
            erros.put("agente", "Escolha um agente");
        }
        String pedido = corpo.pedido() == null ? "" : corpo.pedido().trim();
        if (pedido.isEmpty() || pedido.length() > TEXTO_MAXIMO) {
            erros.put("pedido", "Diga o que você precisa (até 4.000 caracteres)");
        }
        Validacao.falharSeHouver(erros);
        UUID projeto = uuidOu404(corpo.projetoId(), "projeto_nao_encontrado");
        projetos.exigirAtivo(projeto, u.escritorioId(), null);
        UUID id = UUID.randomUUID();
        if (!criar(id, u, projeto, corpo.agente(), pedido, null)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "projeto_nao_encontrado");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(buscar(id, u.escritorioId(), false));
    }

    @Transactional
    @PostMapping(value = "/api/estudio/trabalhos/{id}/decisao", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> decidir(
            @AuthenticationPrincipal UsuarioLogado u, @PathVariable String id, @RequestBody Decisao corpo) {
        Map<String, Object> t = exigir(id, u, "PRONTO");
        String d = corpo.decisao();
        boolean existe = corpo.achado() != null
                && achados(t).stream().anyMatch(a -> a.get("n").asInt() == corpo.achado());
        if (!existe || !(d == null || CORRIGIR.equals(d) || NAO_PROCEDE.equals(d))) {
            throw ApiException.invalido(Map.of("decisao", "Decisão inválida"));
        }
        if (d == null) {
            jdbc.update(
                    "update trabalho_agente set decisoes = decisoes - ?::text where id = ?",
                    corpo.achado().toString(),
                    t.get("id"));
        } else {
            jdbc.update(
                    "update trabalho_agente set decisoes = decisoes || jsonb_build_object(?::text, ?::text) where id = ?",
                    corpo.achado().toString(),
                    d,
                    t.get("id"));
        }
        return buscar((UUID) t.get("id"), u.escritorioId(), false);
    }

    private static List<JsonNode> achados(Map<String, Object> t) {
        List<JsonNode> lista = new ArrayList<>();
        if (t.get("resultado") instanceof JsonNode r && r.get("achados") != null) {
            r.get("achados").forEach(lista::add);
        }
        return lista;
    }

    /** Aprova. Na revisão, exige uma decisão por achado, e o que vai para correção vira tarefa do projeto. */
    @Transactional
    @PostMapping("/api/estudio/trabalhos/{id}/aprovar")
    public Map<String, Object> aprovar(
            @AuthenticationPrincipal UsuarioLogado u,
            @PathVariable String id,
            @RequestBody(required = false) Aprovacao corpo) {
        String comentario = corpo == null || corpo.comentario() == null ? "" : corpo.comentario().trim();
        if (comentario.length() > TEXTO_MAXIMO) {
            throw ApiException.invalido(Map.of("comentario", "Escreva até 4.000 caracteres"));
        }
        Map<String, Object> t = exigir(id, u, "PRONTO");
        String fase = faseDe(t);
        String escolha = corpo == null || corpo.escolha() == null ? null : corpo.escolha().trim();
        JsonNode proposta = null;
        if ("atual".equals(fase)) {
            throw new ApiException(HttpStatus.CONFLICT, "fase_atual");
        } else if ("propostas".equals(fase)) {
            proposta = propostaDe(t, escolha);
            if (proposta == null) {
                throw ApiException.invalido(Map.of("escolha", "Escolha uma proposta"));
            }
        } else if (escolha != null) {
            throw ApiException.invalido(Map.of("escolha", "Este trabalho não tem propostas"));
        }
        JsonNode decisoes = (JsonNode) t.get("decisoes");
        List<String> corrigir = new ArrayList<>();
        for (JsonNode a : achados(t)) {
            JsonNode d = decisoes.get(a.get("n").asString());
            if (d == null) {
                throw new ApiException(HttpStatus.CONFLICT, "faltam_decisoes");
            }
            if (CORRIGIR.equals(d.asString())) {
                corrigir.add(tituloDaTarefa(a.get("titulo").asString()));
            }
        }
        UUID projeto = (UUID) ((Map<?, ?>) t.get("projeto")).get("id");
        LocalDate dia = proximoDiaUtil(Hoje.de(clock));
        for (String titulo : corrigir) {
            jdbc.update(
                    """
                    insert into tarefa (id, escritorio_id, projeto_id, titulo, dia, criado_em)
                    select ?, ?, ?, ?, ?, ?
                    where not exists (select 1 from tarefa
                                      where projeto_id = ? and titulo = ? and concluida_em is null)
                    """,
                    UUID.randomUUID(),
                    u.escritorioId(),
                    projeto,
                    titulo,
                    dia,
                    OffsetDateTime.now(clock),
                    projeto,
                    titulo);
        }
        jdbc.update("update trabalho_agente set estado = 'APROVADO', escolha = ? where id = ?", escolha, t.get("id"));
        eventos.publishEvent(new EntregaEmArquivo.Aprovada((UUID) t.get("id")));
        Agente proximo = Agente.de((String) t.get("agente")).proximo();
        Boolean seguir = corpo == null ? null : corpo.seguir();
        boolean comecou = proximo != null && (seguir == null ? !jaPedido(t, proximo) : seguir);
        if (comecou) {
            criar(UUID.randomUUID(), u, projeto, proximo.id(), proximo.pedidoAutomatico(), instrucoes(t, comentario, proposta));
        }
        Map<String, Object> aprovado = buscar((UUID) t.get("id"), u.escritorioId(), false);
        aprovado.put("comecou", comecou ? proximo.id() : null);
        return aprovado;
    }

    /** Diz ao próximo agente em qual entrega se basear. */
    static String instrucoes(Map<String, Object> aprovado, String comentario, JsonNode proposta) {
        String titulo = ((String) aprovado.get("titulo")).lines().findFirst().orElse("");
        if (titulo.length() > TITULO_NO_PEDIDO) {
            titulo = titulo.substring(0, TITULO_NO_PEDIDO);
        }
        String base = "Baseie-se na entrega que ela aprovou, do "
                + Agente.de((String) aprovado.get("agente")).nome().replace("Agente", "agente")
                + ": \"" + titulo + "\". Se a entrega tiver alternativas e ela não disser qual, siga a recomendada.";
        if (proposta != null) {
            base += "\n\nEla escolheu a proposta \"" + proposta.path("nome").asString("") + "\" (versão "
                    + proposta.path("id").asString("") + " do 3D): " + proposta.path("ideia").asString("")
                    + ". Siga só ela; a outra proposta e a versão Atual servem de referência.";
        }
        return comentario.isEmpty() ? base : base + "\n\nComentário dela ao aprovar: " + comentario;
    }

    static String faseDe(Map<String, Object> t) {
        return t.get("resultado") instanceof JsonNode r && r.path("fase").isString() ? r.path("fase").asString() : null;
    }

    /** A proposta do resultado guardado com este id, ou nulo. */
    static JsonNode propostaDe(Map<String, Object> t, String id) {
        if (id == null || !(t.get("resultado") instanceof JsonNode r) || !r.path("propostas").isArray()) {
            return null;
        }
        for (JsonNode p : r.get("propostas")) {
            if (id.equals(p.path("id").asString(null))) {
                return p;
            }
        }
        return null;
    }

    static String tituloDaTarefa(String achado) {
        String s = "Corrigir: " + achado.substring(0, 1).toLowerCase(java.util.Locale.ROOT) + achado.substring(1);
        return s.length() <= 200 ? s : s.substring(0, 200);
    }

    static LocalDate proximoDiaUtil(LocalDate hoje) {
        LocalDate d = hoje.plusDays(1);
        while (d.getDayOfWeek() == DayOfWeek.SATURDAY || d.getDayOfWeek() == DayOfWeek.SUNDAY) {
            d = d.plusDays(1);
        }
        return d;
    }

    @Transactional
    @PostMapping(value = "/api/estudio/trabalhos/{id}/devolver", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> devolver(
            @AuthenticationPrincipal UsuarioLogado u, @PathVariable String id, @RequestBody Devolucao corpo) {
        boolean propostas = Boolean.TRUE.equals(corpo.propostas());
        String comentario = propostas && (corpo.comentario() == null || corpo.comentario().isBlank())
                ? null
                : texto(corpo.comentario(), "comentario", "Escreva o que o agente deve mudar");
        Map<String, Object> t = exigir(id, u, "PRONTO");
        if (propostas && !"atual".equals(faseDe(t))) {
            throw new ApiException(HttpStatus.CONFLICT, "fase_errada");
        }
        devolverTrabalho(jdbc, t.get("id"), comentario, propostas ? "propostas" : null);
        return buscar((UUID) t.get("id"), u.escritorioId(), false);
    }

    /** Volta o trabalho para o agente refazer com o comentário. Vale também para o do Instagram. */
    public static void devolverTrabalho(JdbcTemplate jdbc, Object id, String comentario, String fasePedida) {
        jdbc.update(
                """
                update trabalho_agente set estado = 'DEVOLVIDO', comentario = ?, rodada = rodada + 1,
                       decisoes = '{}'::jsonb, passo = null, vez = null, visto_em = null,
                       escolha = null, fase_pedida = ?
                where id = ?
                """,
                comentario,
                fasePedida,
                id);
    }

    @Transactional
    @PostMapping("/api/estudio/trabalhos/{id}/tentar")
    public Map<String, Object> tentar(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        Map<String, Object> t = exigir(id, u, "FALHOU", "PARADO");
        jdbc.update(
                """
                update trabalho_agente set estado = case when rodada > 1 then 'DEVOLVIDO' else 'ANDANDO' end,
                       erro = null, passo = 'Lendo os dados do projeto', vez = null, visto_em = null
                where id = ?
                """,
                t.get("id"));
        return buscar((UUID) t.get("id"), u.escritorioId(), false);
    }

    /** Para o trabalho na fila ou em andamento. O ligar.mjs descobre pelo 409 do próximo sinal. */
    @Transactional
    @PostMapping("/api/estudio/trabalhos/{id}/parar")
    public Map<String, Object> parar(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        Map<String, Object> t = exigirParaParar(id, u);
        if (!andando(t.get("estado"))) {
            throw new ApiException(HttpStatus.CONFLICT, "estado_mudou");
        }
        String[] chaves = cadernos(t.get("id"));
        jdbc.update(
                """
                update trabalho_agente set estado = 'PARADO', passo = null, vez = null, visto_em = null, erro = null,
                       caderno_pendente_chave = null, caderno_pendente_tamanho = null
                where id = ?
                """,
                t.get("id"));
        apagarDepois(chaves[1]);
        return buscar((UUID) t.get("id"), u.escritorioId(), false, titular(u));
    }

    /** Exclui o trabalho; o PDF dele continua em Arquivos como arquivo comum. */
    @Transactional
    @DeleteMapping("/api/estudio/trabalhos/{id}")
    public ResponseEntity<Void> excluir(
            @AuthenticationPrincipal UsuarioLogado u, @PathVariable String id, @RequestParam(required = false) String parar) {
        Map<String, Object> t = exigirParaParar(id, u);
        if (andando(t.get("estado")) && !"1".equals(parar)) {
            throw new ApiException(HttpStatus.CONFLICT, "em_andamento");
        }
        String[] chaves = cadernos(t.get("id"));
        jdbc.update("update arquivo_versao set trabalho_id = null where trabalho_id = ?", t.get("id"));
        jdbc.update("delete from trabalho_agente where id = ?", t.get("id"));
        apagarDepois(chaves[0], chaves[1]);
        return ResponseEntity.noContent().build();
    }

    /** PDF do caderno executivo do trabalho; com baixar=1 sai como anexo, com o nome que ele tem em Arquivos. */
    @GetMapping("/api/estudio/trabalhos/{id}/caderno")
    public ResponseEntity<InputStreamResource> caderno(
            @AuthenticationPrincipal UsuarioLogado u,
            @PathVariable String id,
            @RequestParam(required = false) String baixar) {
        UUID trabalho = uuidOu404(id, "caderno_nao_encontrado");
        String[] t = jdbc
                .query(
                        "select caderno_chave, agente, pedido from trabalho_agente"
                                + " where id = ? and escritorio_id = ? and caderno_chave is not null",
                        (rs, n) -> new String[] {rs.getString(1), rs.getString(2), rs.getString(3)},
                        trabalho,
                        u.escritorioId())
                .stream()
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "caderno_nao_encontrado"));
        String nome = EntregaEmArquivo.nome(Agente.de(t[1]), t[2]);
        String disposicao = "1".equals(baixar) ? TiposDeArquivo.anexo(nome) : "inline";
        return ResponseEntity.ok()
                .header("Content-Type", "application/pdf")
                .header("Content-Disposition", disposicao)
                .header("X-Content-Type-Options", "nosniff")
                .header("Cache-Control", "private")
                .body(new InputStreamResource(armazenamento.ler(t[0])));
    }

    /** Prancha que o achado aponta, servida pelo próprio sistema para a tela poder desenhar por cima. */
    @GetMapping("/api/estudio/trabalhos/{id}/arquivos/{arquivoId}/{numero}")
    public ResponseEntity<InputStreamResource> arquivo(
            @AuthenticationPrincipal UsuarioLogado u,
            @PathVariable String id,
            @PathVariable String arquivoId,
            @PathVariable int numero) {
        UUID trabalho = uuidOu404(id, "trabalho_nao_encontrado");
        buscar(trabalho, u.escritorioId(), false);
        return conteudo(jdbc, armazenamento, trabalho, uuidOu404(arquivoId, "arquivo_nao_encontrado"), numero);
    }

    /** Só entrega arquivo do mesmo projeto do trabalho. */
    static ResponseEntity<InputStreamResource> conteudo(
            JdbcTemplate jdbc, Armazenamento armazenamento, UUID trabalho, UUID arquivo, int numero) {
        String[] v = jdbc
                .query(
                        """
                        select v.chave, v.extensao from trabalho_agente t
                        join arquivo a on a.projeto_id = t.projeto_id and a.escritorio_id = t.escritorio_id
                        join arquivo_versao v on v.arquivo_id = a.id
                        where t.id = ? and a.id = ? and v.numero = ?
                        """,
                        (rs, n) -> new String[] {rs.getString("chave"), rs.getString("extensao")},
                        trabalho,
                        arquivo,
                        numero)
                .stream()
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "arquivo_nao_encontrado"));
        return ResponseEntity.ok()
                .header("Content-Type", TiposDeArquivo.contentType(v[1]))
                .header("X-Content-Type-Options", "nosniff")
                .header("Cache-Control", "private, max-age=3600")
                .body(new InputStreamResource(armazenamento.ler(v[0])));
    }
}
