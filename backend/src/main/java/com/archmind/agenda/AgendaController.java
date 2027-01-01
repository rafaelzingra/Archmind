package com.archmind.agenda;

import com.archmind.acesso.ApiException;
import com.archmind.acesso.UsuarioLogado;
import com.archmind.acesso.Validacao;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AgendaController {

    public record Corpo(String titulo, String tipo, String dia, String inicio, String fim, String projetoId, String local) {}

    public record NovoDia(String dia, String inicio, String fim) {}

    private static final int MAXIMO_DIAS = 42;
    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");
    private static final String NAO_ENCONTRADO = "compromisso_nao_encontrado";

    private static final String SELECT =
            """
            select c.id, c.titulo, c.tipo, c.dia, c.inicio, c.fim, c.local, p.id as p_id, p.nome as p_nome
            from compromisso c left join projeto p on p.id = c.projeto_id and p.escritorio_id = c.escritorio_id
            """;

    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final com.archmind.projetos.ProjetoServico projetos;

    public AgendaController(JdbcTemplate jdbc, Clock clock, com.archmind.projetos.ProjetoServico projetos) {
        this.projetos = projetos;
        this.jdbc = jdbc;
        this.clock = clock;
    }

    private static Map<String, Object> mapear(java.sql.ResultSet rs, int n) throws java.sql.SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", rs.getObject("id", UUID.class));
        m.put("titulo", rs.getString("titulo"));
        m.put("tipo", rs.getString("tipo"));
        m.put("dia", rs.getObject("dia", LocalDate.class).toString());
        m.put("inicio", rs.getObject("inicio", LocalTime.class).format(HORA));
        m.put("fim", rs.getObject("fim", LocalTime.class).format(HORA));
        m.put("local", rs.getString("local"));
        UUID projeto = rs.getObject("p_id", UUID.class);
        if (projeto == null) {
            m.put("projeto", null);
        } else {
            Map<String, Object> p = new LinkedHashMap<>();
            p.put("id", projeto);
            p.put("nome", rs.getString("p_nome"));
            m.put("projeto", p);
        }
        return m;
    }

    private static UUID uuidOuNulo(String s) {
        try {
            return UUID.fromString(s);
        } catch (IllegalArgumentException | NullPointerException e) {
            return null;
        }
    }

    private static LocalDate dataOuNula(String s) {
        try {
            return s == null ? null : LocalDate.parse(s.trim());
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    private static LocalTime horaOuNula(String s) {
        try {
            return s == null ? null : LocalTime.parse(s.trim());
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    private Map<String, Object> buscar(UUID id, UUID escritorio) {
        List<Map<String, Object>> r =
                jdbc.query(SELECT + " where c.id = ? and c.escritorio_id = ?", AgendaController::mapear, id, escritorio);
        if (r.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, NAO_ENCONTRADO);
        }
        return r.get(0);
    }

    private UUID idOu404(String id) {
        UUID uuid = uuidOuNulo(id);
        if (uuid == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, NAO_ENCONTRADO);
        }
        return uuid;
    }

    @GetMapping("/api/agenda")
    public Map<String, Object> semana(
            @AuthenticationPrincipal UsuarioLogado u,
            @RequestParam(required = false) String de,
            @RequestParam(required = false) String ate) {
        LocalDate d = dataOuNula(de);
        LocalDate a = dataOuNula(ate);
        if (d == null || a == null || a.isBefore(d) || ChronoUnit.DAYS.between(d, a) + 1 > MAXIMO_DIAS) {
            throw ApiException.invalido(Map.of("intervalo", "Informe de e ate válidos, com no máximo 42 dias"));
        }
        List<Map<String, Object>> compromissos = jdbc.query(
                SELECT + " where c.escritorio_id = ? and c.dia between ? and ? order by c.dia, c.inicio, c.titulo",
                AgendaController::mapear,
                u.escritorioId(),
                d,
                a);
        List<Map<String, Object>> prazos = jdbc.query(
                """
                select id, nome, etapa, prazo from projeto
                where escritorio_id = ? and arquivado_em is null and prazo between ? and ? order by prazo, nome
                """,
                (rs, n) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("projetoId", rs.getObject("id", UUID.class));
                    m.put("projetoNome", rs.getString("nome"));
                    m.put("etapa", rs.getString("etapa"));
                    m.put("dia", rs.getObject("prazo", LocalDate.class).toString());
                    return m;
                },
                u.escritorioId(),
                d,
                a);
        List<Map<String, Object>> orcamentos = "TITULAR".equals(u.papel())
                ? jdbc.query(
                        """
                        select id, solicitante_nome, prazo_orcamento from cotacao
                        where escritorio_id = ? and situacao = 'A_ENVIAR' and prazo_orcamento between ? and ?
                        order by prazo_orcamento, solicitante_nome
                        """,
                        (rs, n) -> {
                            Map<String, Object> m = new LinkedHashMap<>();
                            m.put("cotacaoId", rs.getObject("id", UUID.class));
                            m.put("solicitante", rs.getString("solicitante_nome"));
                            m.put("dia", rs.getObject("prazo_orcamento", LocalDate.class).toString());
                            return m;
                        },
                        u.escritorioId(),
                        d,
                        a)
                : List.of();
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("compromissos", compromissos);
        r.put("prazos", prazos);
        r.put("orcamentos", orcamentos);
        return r;
    }

    private record Validado(String titulo, String tipo, LocalDate dia, LocalTime inicio, LocalTime fim, UUID projeto, String local) {}

    private static void validarHoras(LocalTime inicio, LocalTime fim, Map<String, String> erros) {
        if (inicio == null) {
            erros.put("inicio", "Informe a hora de início");
        }
        if (fim == null) {
            erros.put("fim", "Informe a hora de fim");
        } else if (inicio != null && !fim.isAfter(inicio)) {
            erros.put("fim", "A hora de fim precisa ser depois do início");
        }
    }

    private Validado validar(Corpo c, UUID escritorio, UUID projetoAtual) {
        Map<String, String> erros = Validacao.novo();
        String titulo = c.titulo() == null ? "" : c.titulo().trim();
        if (titulo.isEmpty() || titulo.length() > 120) {
            erros.put("titulo", "Informe o título (até 120 caracteres)");
        }
        String tipo = c.tipo();
        if (!"REUNIAO".equals(tipo) && !"VISITA".equals(tipo)) {
            erros.put("tipo", "Escolha Reunião ou Obra");
        }
        LocalDate dia = dataOuNula(c.dia());
        if (dia == null) {
            erros.put("dia", "Informe o dia");
        }
        LocalTime inicio = horaOuNula(c.inicio());
        LocalTime fim = horaOuNula(c.fim());
        validarHoras(inicio, fim, erros);
        String local = c.local() == null ? null : c.local().trim();
        if (local != null && local.length() > 120) {
            erros.put("local", "O local pode ter até 120 caracteres");
        }
        UUID projeto = null;
        if (c.projetoId() != null) {
            projeto = uuidOuNulo(c.projetoId());
            if (projeto == null) {
                erros.put("projeto", "Escolha um projeto válido");
            }
        }
        Validacao.falharSeHouver(erros);
        if (projeto != null) {
            Integer existe = jdbc.queryForObject(
                    "select count(*) from projeto where id = ? and escritorio_id = ?",
                    Integer.class,
                    projeto,
                    escritorio);
            if (existe == null || existe == 0) {
                throw ApiException.invalido(Map.of("projeto", "Escolha um projeto válido"));
            }
            projetos.exigirAtivo(projeto, escritorio, projetoAtual);
        }
        return new Validado(titulo, tipo, dia, inicio, fim, projeto, local);
    }

    @PostMapping(value = "/api/compromissos", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> criar(
            @AuthenticationPrincipal UsuarioLogado u, @RequestBody Corpo corpo) {
        Validado v = validar(corpo, u.escritorioId(), null);
        UUID id = UUID.randomUUID();
        jdbc.update(
                "insert into compromisso (id, escritorio_id, projeto_id, titulo, tipo, dia, inicio, fim, local, criado_em)"
                        + " values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                id,
                u.escritorioId(),
                v.projeto(),
                v.titulo(),
                v.tipo(),
                v.dia(),
                v.inicio(),
                v.fim(),
                v.local() == null || v.local().isEmpty() ? null : v.local(),
                OffsetDateTime.now(clock));
        return ResponseEntity.status(HttpStatus.CREATED).body(buscar(id, u.escritorioId()));
    }

    @GetMapping("/api/compromissos/{id}")
    public Map<String, Object> abrir(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        return buscar(idOu404(id), u.escritorioId());
    }

    @PutMapping(value = "/api/compromissos/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> editar(
            @AuthenticationPrincipal UsuarioLogado u, @PathVariable String id, @RequestBody Corpo corpo) {
        UUID uuid = idOu404(id);
        Map<String, Object> atual = buscar(uuid, u.escritorioId());
        Object projetoAtual = atual.get("projeto") instanceof Map<?, ?> p ? p.get("id") : null;
        Validado v = validar(corpo, u.escritorioId(), (UUID) projetoAtual);
        String local;
        if (v.local() == null) {
            Object atualLocal = atual.get("local");
            local = atualLocal == null ? null : atualLocal.toString();
        } else {
            local = v.local().isEmpty() ? null : v.local();
        }
        jdbc.update(
                "update compromisso set projeto_id = ?, titulo = ?, tipo = ?, dia = ?, inicio = ?, fim = ?, local = ?"
                        + " where id = ? and escritorio_id = ?",
                v.projeto(),
                v.titulo(),
                v.tipo(),
                v.dia(),
                v.inicio(),
                v.fim(),
                local,
                uuid,
                u.escritorioId());
        return buscar(uuid, u.escritorioId());
    }

    @PatchMapping(value = "/api/compromissos/{id}/dia", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> mudarDia(
            @AuthenticationPrincipal UsuarioLogado u, @PathVariable String id, @RequestBody NovoDia corpo) {
        UUID uuid = idOu404(id);
        buscar(uuid, u.escritorioId());
        Map<String, String> erros = Validacao.novo();
        LocalDate dia = dataOuNula(corpo.dia());
        if (dia == null) {
            erros.put("dia", "Informe o dia");
        }
        // Sem início e fim, o horário fica como está.
        boolean mudaHora = corpo.inicio() != null || corpo.fim() != null;
        LocalTime inicio = horaOuNula(corpo.inicio());
        LocalTime fim = horaOuNula(corpo.fim());
        if (mudaHora) {
            validarHoras(inicio, fim, erros);
        }
        Validacao.falharSeHouver(erros);
        jdbc.update(
                "update compromisso set dia = ?, inicio = coalesce(?::time, inicio), fim = coalesce(?::time, fim)"
                        + " where id = ? and escritorio_id = ?",
                dia,
                inicio,
                fim,
                uuid,
                u.escritorioId());
        return buscar(uuid, u.escritorioId());
    }

    @DeleteMapping("/api/compromissos/{id}")
    public ResponseEntity<Void> excluir(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        int n = jdbc.update(
                "delete from compromisso where id = ? and escritorio_id = ?", idOu404(id), u.escritorioId());
        if (n == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, NAO_ENCONTRADO);
        }
        return ResponseEntity.noContent().build();
    }
}
