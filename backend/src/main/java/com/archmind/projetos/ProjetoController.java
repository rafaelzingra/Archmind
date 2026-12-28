package com.archmind.projetos;

import com.archmind.acesso.ApiException;
import com.archmind.acesso.UsuarioLogado;
import com.archmind.projetos.ProjetoServico.NovoProjeto;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ProjetoController {

    public record Avanco(String etapaAtual) {}

    private static final String SELECT =
            """
            select p.id, p.nome, p.prazo, p.area_m2, p.etapa,
                   c.id as c_id, c.nome as c_nome, c.email as c_email, c.telefone as c_telefone
            from projeto p join cliente c on c.id = p.cliente_id
            """;

    private final JdbcTemplate jdbc;
    private final ProjetoServico servico;

    public ProjetoController(JdbcTemplate jdbc, ProjetoServico servico) {
        this.jdbc = jdbc;
        this.servico = servico;
    }

    private static Map<String, Object> mapear(java.sql.ResultSet rs, int n) throws java.sql.SQLException {
        Map<String, Object> cliente = new LinkedHashMap<>();
        cliente.put("id", rs.getObject("c_id", UUID.class));
        cliente.put("nome", rs.getString("c_nome"));
        cliente.put("email", rs.getString("c_email"));
        cliente.put("telefone", rs.getString("c_telefone"));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", rs.getObject("id", UUID.class));
        m.put("nome", rs.getString("nome"));
        m.put("prazo", rs.getObject("prazo", LocalDate.class).toString());
        m.put("areaM2", rs.getBigDecimal("area_m2"));
        m.put("etapa", rs.getString("etapa"));
        m.put("cliente", cliente);
        return m;
    }

    public static Map<String, Object> projetoJson(JdbcTemplate jdbc, UUID id, UUID escritorio) {
        return jdbc.query(SELECT + " where p.id = ? and p.escritorio_id = ?", ProjetoController::mapear, id, escritorio)
                .get(0);
    }

    private static UUID uuidOuNulo(String s) {
        try {
            return UUID.fromString(s);
        } catch (IllegalArgumentException | NullPointerException e) {
            return null;
        }
    }

    private Map<String, Object> buscar(UUID id, UUID escritorio) {
        List<Map<String, Object>> r =
                jdbc.query(SELECT + " where p.id = ? and p.escritorio_id = ?", ProjetoController::mapear, id, escritorio);
        if (r.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "projeto_nao_encontrado");
        }
        return r.get(0);
    }

    @GetMapping("/api/projetos")
    public List<Map<String, Object>> listar(@AuthenticationPrincipal UsuarioLogado u) {
        return jdbc.query(
                SELECT + " where p.escritorio_id = ? order by p.prazo, p.nome, p.criado_em",
                ProjetoController::mapear,
                u.escritorioId());
    }

    @GetMapping("/api/projetos/{id}")
    public Map<String, Object> abrir(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        UUID uuid = uuidOuNulo(id);
        if (uuid == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "projeto_nao_encontrado");
        }
        return buscar(uuid, u.escritorioId());
    }

    @PostMapping(value = "/api/projetos", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> criar(
            @AuthenticationPrincipal UsuarioLogado u, @RequestBody NovoProjeto corpo) {
        UUID id = servico.criar(u.escritorioId(), corpo);
        return ResponseEntity.status(HttpStatus.CREATED).body(buscar(id, u.escritorioId()));
    }

    @PostMapping(value = "/api/projetos/{id}/avancar", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> avancar(
            @AuthenticationPrincipal UsuarioLogado u, @PathVariable String id, @RequestBody Avanco corpo) {
        Etapa atual = Etapa.de(corpo.etapaAtual());
        if (atual == null) {
            throw ApiException.invalido(Map.of("etapaAtual", "Etapa inválida"));
        }
        UUID uuid = uuidOuNulo(id);
        if (uuid == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "projeto_nao_encontrado");
        }
        Map<String, Object> existente = buscar(uuid, u.escritorioId());
        Etapa proxima = atual.proxima();
        if (proxima == null) {
            if (Etapa.OBRA.name().equals(existente.get("etapa"))) {
                throw new ApiException(HttpStatus.CONFLICT, "ultima_etapa");
            }
            throw new ApiException(HttpStatus.CONFLICT, "etapa_desatualizada");
        }
        int n = jdbc.update(
                "update projeto set etapa = ? where id = ? and escritorio_id = ? and etapa = ?",
                proxima.name(),
                uuid,
                u.escritorioId(),
                atual.name());
        if (n == 0) {
            throw new ApiException(HttpStatus.CONFLICT, "etapa_desatualizada");
        }
        return buscar(uuid, u.escritorioId());
    }
}
