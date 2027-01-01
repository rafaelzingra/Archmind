package com.archmind.tarefas;

import com.archmind.acesso.ApiException;
import com.archmind.acesso.UsuarioLogado;
import com.archmind.acesso.Validacao;
import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TarefaController {

    public record NovaTarefa(String titulo, String projetoId, String dia) {}

    private static final String SELECT =
            """
            select t.id, t.titulo, t.dia, t.concluida_em, p.id as p_id, p.nome as p_nome
            from tarefa t left join projeto p on p.id = t.projeto_id and p.escritorio_id = t.escritorio_id
            """;

    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final com.archmind.projetos.ProjetoServico projetos;

    public TarefaController(JdbcTemplate jdbc, Clock clock, com.archmind.projetos.ProjetoServico projetos) {
        this.projetos = projetos;
        this.jdbc = jdbc;
        this.clock = clock;
    }

    private static Map<String, Object> mapear(java.sql.ResultSet rs, int n) throws java.sql.SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", rs.getObject("id", UUID.class));
        m.put("titulo", rs.getString("titulo"));
        LocalDate dia = rs.getObject("dia", LocalDate.class);
        m.put("dia", dia == null ? null : dia.toString());
        m.put("concluida", rs.getObject("concluida_em") != null);
        UUID pid = rs.getObject("p_id", UUID.class);
        if (pid == null) {
            m.put("projeto", null);
        } else {
            Map<String, Object> p = new LinkedHashMap<>();
            p.put("id", pid);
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

    private static UUID idOu404(String id) {
        UUID uuid = uuidOuNulo(id);
        if (uuid == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "tarefa_nao_encontrada");
        }
        return uuid;
    }

    private Map<String, Object> buscar(UUID id, UUID escritorio) {
        List<Map<String, Object>> r =
                jdbc.query(SELECT + " where t.id = ? and t.escritorio_id = ?", TarefaController::mapear, id, escritorio);
        if (r.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "tarefa_nao_encontrada");
        }
        return r.get(0);
    }

    @GetMapping("/api/tarefas")
    public List<Map<String, Object>> listar(@AuthenticationPrincipal UsuarioLogado u) {
        return jdbc.query(
                SELECT + " where t.escritorio_id = ? order by t.dia asc nulls last, t.criado_em, t.id",
                TarefaController::mapear,
                u.escritorioId());
    }

    @PostMapping(value = "/api/tarefas", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> criar(
            @AuthenticationPrincipal UsuarioLogado u, @RequestBody NovaTarefa corpo) {
        Map<String, String> erros = Validacao.novo();
        String titulo = corpo.titulo() == null ? "" : corpo.titulo().trim();
        if (titulo.isEmpty() || titulo.length() > 200) {
            erros.put("titulo", "Informe o título da tarefa (até 200 caracteres)");
        }
        LocalDate dia = null;
        if (corpo.dia() != null) {
            try {
                dia = LocalDate.parse(corpo.dia().trim());
            } catch (DateTimeParseException e) {
                erros.put("dia", "Informe um dia válido");
            }
        }
        UUID projetoId = null;
        if (corpo.projetoId() != null) {
            projetoId = uuidOuNulo(corpo.projetoId());
            if (projetoId == null) {
                erros.put("projetoId", "Escolha um projeto válido");
            }
        }
        Validacao.falharSeHouver(erros);

        if (projetoId != null) {
            Integer existe = jdbc.queryForObject(
                    "select count(*) from projeto where id = ? and escritorio_id = ?",
                    Integer.class,
                    projetoId,
                    u.escritorioId());
            if (existe == null || existe == 0) {
                throw new ApiException(HttpStatus.NOT_FOUND, "projeto_invalido");
            }
            projetos.exigirAtivo(projetoId, u.escritorioId(), null);
        }
        UUID id = UUID.randomUUID();
        jdbc.update(
                "insert into tarefa (id, escritorio_id, projeto_id, titulo, dia, criado_em) values (?, ?, ?, ?, ?, ?)",
                id,
                u.escritorioId(),
                projetoId,
                titulo,
                dia,
                OffsetDateTime.now(clock));
        return ResponseEntity.status(HttpStatus.CREATED).body(buscar(id, u.escritorioId()));
    }

    @PatchMapping(value = "/api/tarefas/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> alterar(
            @AuthenticationPrincipal UsuarioLogado u,
            @PathVariable String id,
            @RequestBody Map<String, Object> corpo) {
        boolean temDia = corpo.containsKey("dia");
        boolean temConcluida = corpo.containsKey("concluida");
        Map<String, String> erros = Validacao.novo();
        boolean temTitulo = corpo.containsKey("titulo");
        if (!temDia && !temConcluida && !temTitulo) {
            erros.put("corpo", "Informe o título, o dia ou o estado da tarefa");
        }
        String titulo = null;
        if (temTitulo) {
            titulo = corpo.get("titulo") instanceof String s ? s.trim() : "";
            if (titulo.isEmpty() || titulo.length() > 200) {
                erros.put("titulo", "Informe o título da tarefa (até 200 caracteres)");
            }
        }
        LocalDate dia = null;
        if (temDia && corpo.get("dia") != null) {
            try {
                dia = corpo.get("dia") instanceof String s ? LocalDate.parse(s.trim()) : null;
            } catch (DateTimeParseException e) {
                // erro abaixo
            }
            if (dia == null) {
                erros.put("dia", "Informe um dia válido");
            }
        }
        Boolean concluida = null;
        if (temConcluida) {
            if (corpo.get("concluida") instanceof Boolean b) {
                concluida = b;
            } else {
                erros.put("concluida", "Informe verdadeiro ou falso");
            }
        }
        Validacao.falharSeHouver(erros);
        UUID uuid = idOu404(id);
        UUID esc = u.escritorioId();
        buscar(uuid, esc);
        if (titulo != null) {
            jdbc.update("update tarefa set titulo = ? where id = ? and escritorio_id = ?", titulo, uuid, esc);
        }
        if (temDia) {
            jdbc.update("update tarefa set dia = ? where id = ? and escritorio_id = ?", dia, uuid, esc);
        }
        if (concluida != null) {
            if (concluida) {
                jdbc.update(
                        "update tarefa set concluida_em = ? where id = ? and escritorio_id = ? and concluida_em is null",
                        OffsetDateTime.now(clock),
                        uuid,
                        esc);
            } else {
                jdbc.update(
                        "update tarefa set concluida_em = null where id = ? and escritorio_id = ?", uuid, esc);
            }
        }
        return buscar(uuid, esc);
    }

    @DeleteMapping("/api/tarefas/{id}")
    public ResponseEntity<Void> excluir(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        int n = jdbc.update(
                "delete from tarefa where id = ? and escritorio_id = ?", idOu404(id), u.escritorioId());
        if (n == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, "tarefa_nao_encontrada");
        }
        return ResponseEntity.noContent().build();
    }
}
