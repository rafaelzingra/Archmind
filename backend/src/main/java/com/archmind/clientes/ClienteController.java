package com.archmind.clientes;

import com.archmind.acesso.UsuarioLogado;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ClienteController {

    private final JdbcTemplate jdbc;

    public ClienteController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/api/clientes")
    public List<Map<String, Object>> listar(@AuthenticationPrincipal UsuarioLogado u) {
        return jdbc.query(
                "select id, nome, email, telefone from cliente where escritorio_id = ? order by lower(nome), nome, criado_em",
                (rs, n) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", rs.getObject("id", UUID.class));
                    m.put("nome", rs.getString("nome"));
                    m.put("email", rs.getString("email"));
                    m.put("telefone", rs.getString("telefone"));
                    return m;
                },
                u.escritorioId());
    }
}
