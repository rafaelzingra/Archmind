package com.archmind.clientes;

import com.archmind.acesso.ApiException;
import com.archmind.acesso.UsuarioLogado;
import com.archmind.acesso.Validacao;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ClienteController {

    private static final String SELECT =
            """
            select c.id, c.nome, c.email, c.telefone, c.arquivado_em,
                   (select count(*) from projeto p
                     where p.cliente_id = c.id and p.escritorio_id = c.escritorio_id
                       and p.arquivado_em is null) as projetos_ativos
            from cliente c
            """;

    private final JdbcTemplate jdbc;
    private final Clock clock;

    public ClienteController(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    private static Map<String, Object> mapear(java.sql.ResultSet rs, int n) throws java.sql.SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", rs.getObject("id", UUID.class));
        m.put("nome", rs.getString("nome"));
        m.put("email", rs.getString("email"));
        m.put("telefone", rs.getString("telefone"));
        OffsetDateTime arq = rs.getObject("arquivado_em", OffsetDateTime.class);
        m.put("arquivadoEm", arq == null ? null : arq.toString());
        m.put("projetosAtivos", rs.getInt("projetos_ativos"));
        return m;
    }

    private static UUID uuidOuNulo(String s) {
        try {
            return UUID.fromString(s);
        } catch (IllegalArgumentException | NullPointerException e) {
            return null;
        }
    }

    private Map<String, Object> buscar(String id, UUID escritorio) {
        UUID uuid = uuidOuNulo(id);
        List<Map<String, Object>> r = uuid == null
                ? List.of()
                : jdbc.query(SELECT + " where c.id = ? and c.escritorio_id = ?", ClienteController::mapear, uuid, escritorio);
        if (r.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "cliente_nao_encontrado");
        }
        return r.get(0);
    }

    @GetMapping("/api/clientes")
    public List<Map<String, Object>> listar(
            @AuthenticationPrincipal UsuarioLogado u, @RequestParam(defaultValue = "false") boolean arquivados) {
        return jdbc.query(
                SELECT + " where c.escritorio_id = ? and (c.arquivado_em is not null) = ?"
                        + " order by lower(c.nome), c.nome, c.criado_em",
                ClienteController::mapear,
                u.escritorioId(),
                arquivados);
    }

    @PutMapping(value = "/api/clientes/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> editar(
            @AuthenticationPrincipal UsuarioLogado u, @PathVariable String id, @RequestBody Map<String, Object> corpo) {
        Map<String, Object> atual = buscar(id, u.escritorioId());
        if (atual.get("arquivadoEm") != null) {
            throw new ApiException(HttpStatus.CONFLICT, "cliente_arquivado");
        }
        Map<String, String> erros = Validacao.novo();
        List<String> sets = new ArrayList<>();
        List<Object> args = new ArrayList<>();
        if (corpo.containsKey("nome")) {
            String nome = corpo.get("nome") instanceof String s ? s.trim() : "";
            if (nome.isEmpty() || nome.length() > 120) {
                erros.put("nome", "Informe o nome do cliente (até 120 caracteres)");
            } else {
                sets.add("nome = ?");
                args.add(nome);
            }
        }
        if (corpo.containsKey("email")) {
            Object v = corpo.get("email");
            String email = v == null ? "" : v instanceof String s ? s.trim() : null;
            if (email == null || (!email.isEmpty() && !Validacao.emailValido(email))) {
                erros.put("email", "Informe um e-mail válido");
            } else {
                sets.add("email = ?");
                args.add(email.isEmpty() ? null : email);
            }
        }
        if (corpo.containsKey("telefone")) {
            Object v = corpo.get("telefone");
            String tel = v == null ? "" : v instanceof String s ? s.trim() : null;
            if (tel == null || tel.length() > 30) {
                erros.put("telefone", "O telefone pode ter até 30 caracteres");
            } else {
                sets.add("telefone = ?");
                args.add(tel.isEmpty() ? null : tel);
            }
        }
        Validacao.falharSeHouver(erros);
        if (!sets.isEmpty()) {
            args.add(atual.get("id"));
            args.add(u.escritorioId());
            jdbc.update("update cliente set " + String.join(", ", sets) + " where id = ? and escritorio_id = ?", args.toArray());
        }
        return buscar(id, u.escritorioId());
    }

    @PostMapping("/api/clientes/{id}/arquivar")
    @Transactional
    public ResponseEntity<Object> arquivar(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        Map<String, Object> atual = buscar(id, u.escritorioId());
        UUID uuid = (UUID) atual.get("id");
        // trava o cliente: criar projeto para ele espera esta transação
        jdbc.queryForList("select id from cliente where id = ? for update", uuid);
        List<Map<String, Object>> projetos = jdbc.query(
                "select id, nome from projeto where cliente_id = ? and escritorio_id = ? and arquivado_em is null"
                        + " order by nome",
                (rs, n) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", rs.getObject("id", UUID.class));
                    m.put("nome", rs.getString("nome"));
                    return m;
                },
                uuid,
                u.escritorioId());
        if (!projetos.isEmpty()) {
            Map<String, Object> corpo = new LinkedHashMap<>();
            corpo.put("erro", "cliente_com_projeto_ativo");
            corpo.put("projetos", projetos);
            return ResponseEntity.status(HttpStatus.CONFLICT).body(corpo);
        }
        jdbc.update(
                "update cliente set arquivado_em = coalesce(arquivado_em, ?) where id = ? and escritorio_id = ?",
                OffsetDateTime.now(clock),
                uuid,
                u.escritorioId());
        return ResponseEntity.ok(buscar(id, u.escritorioId()));
    }

    @PostMapping("/api/clientes/{id}/restaurar")
    public Map<String, Object> restaurar(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        Map<String, Object> atual = buscar(id, u.escritorioId());
        jdbc.update("update cliente set arquivado_em = null where id = ? and escritorio_id = ?", atual.get("id"), u.escritorioId());
        return buscar(id, u.escritorioId());
    }
}
