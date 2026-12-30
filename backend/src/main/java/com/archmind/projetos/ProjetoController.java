package com.archmind.projetos;

import com.archmind.acesso.ApiException;
import com.archmind.acesso.UsuarioLogado;
import com.archmind.projetos.ProjetoServico.NovoProjeto;
import com.archmind.acesso.Validacao;
import java.time.LocalDate;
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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ProjetoController {

    public record Avanco(String etapaAtual) {}

    private static final String SELECT =
            """
            select p.id, p.nome, p.prazo, p.area_m2, p.etapa, p.tipo, p.local, p.marco_rotulo, p.arquivado_em,
                   c.id as c_id, c.nome as c_nome, c.email as c_email, c.telefone as c_telefone,
                   c.arquivado_em as c_arquivado_em,
                   pl.arquivo_id as pl_arquivo, pl.numero as pl_versao, pl.nome as pl_nome
            from projeto p join cliente c on c.id = p.cliente_id
            left join lateral (
                select a.id as arquivo_id, v.numero, a.nome
                from arquivo a
                join arquivo_versao v on v.arquivo_id = a.id
                where a.id = p.planta_arquivo_id
                  and v.numero = (select max(v2.numero) from arquivo_versao v2 where v2.arquivo_id = a.id)
                  and lower(v.extensao) in ('png', 'jpg', 'jpeg')
            ) pl on true
            """;

    private static final java.util.Set<String> IMAGENS = java.util.Set.of("png", "jpg", "jpeg");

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
        java.time.OffsetDateTime cArq = rs.getObject("c_arquivado_em", java.time.OffsetDateTime.class);
        cliente.put("arquivadoEm", cArq == null ? null : cArq.toString());
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", rs.getObject("id", UUID.class));
        m.put("nome", rs.getString("nome"));
        LocalDate prazo = rs.getObject("prazo", LocalDate.class);
        m.put("prazo", prazo == null ? null : prazo.toString());
        m.put("areaM2", rs.getBigDecimal("area_m2"));
        m.put("etapa", rs.getString("etapa"));
        m.put("cliente", cliente);
        m.put("tipo", rs.getString("tipo"));
        m.put("local", rs.getString("local"));
        m.put("marcoRotulo", rs.getString("marco_rotulo"));
        java.time.OffsetDateTime arq = rs.getObject("arquivado_em", java.time.OffsetDateTime.class);
        m.put("arquivadoEm", arq == null ? null : arq.toString());
        UUID plArquivo = rs.getObject("pl_arquivo", UUID.class);
        if (plArquivo == null) {
            m.put("planta", null);
        } else {
            Map<String, Object> planta = new LinkedHashMap<>();
            planta.put("arquivoId", plArquivo);
            planta.put("versao", rs.getInt("pl_versao"));
            planta.put("nome", rs.getString("pl_nome"));
            m.put("planta", planta);
        }
        return m;
    }

    public static Map<String, Object> projetoJson(JdbcTemplate jdbc, UUID id, UUID escritorio) {
        return jdbc.query(SELECT + " where p.id = ? and p.escritorio_id = ?", ProjetoController::mapear, id, escritorio)
                .get(0);
    }

    private static void exigirAtivo(Map<String, Object> projeto) {
        if (projeto.get("arquivadoEm") != null) {
            throw new ApiException(HttpStatus.CONFLICT, "projeto_arquivado");
        }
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
    public List<Map<String, Object>> listar(
            @AuthenticationPrincipal UsuarioLogado u,
            @org.springframework.web.bind.annotation.RequestParam(defaultValue = "false") boolean arquivados) {
        return jdbc.query(
                SELECT + " where p.escritorio_id = ? and (p.arquivado_em is not null) = ?"
                        + " order by p.prazo, p.nome, p.criado_em",
                ProjetoController::mapear,
                u.escritorioId(),
                arquivados);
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

    @PutMapping(value = "/api/projetos/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> editar(
            @AuthenticationPrincipal UsuarioLogado u,
            @PathVariable String id,
            @RequestBody Map<String, Object> corpo) {
        UUID uuid = uuidOuNulo(id);
        if (uuid == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "projeto_nao_encontrado");
        }
        exigirAtivo(buscar(uuid, u.escritorioId()));
        Map<String, String> erros = Validacao.novo();
        List<String> sets = new ArrayList<>();
        List<Object> args = new ArrayList<>();
        if (corpo.containsKey("nome")) {
            String nome = corpo.get("nome") instanceof String s ? s.trim() : "";
            if (nome.isEmpty() || nome.length() > 120) {
                erros.put("nome", "Informe o nome do projeto (até 120 caracteres)");
            } else {
                sets.add("nome = ?");
                args.add(nome);
            }
        }
        prazoEArea(corpo, erros, sets, args);
        texto(corpo, "tipo", 60, "O tipo pode ter até 60 caracteres", erros, sets, args);
        texto(corpo, "local", 120, "O local pode ter até 120 caracteres", erros, sets, args);
        texto(corpo, "marcoRotulo", 40, "O rótulo do marco pode ter até 40 caracteres", erros, sets, args);
        if (corpo.containsKey("plantaArquivoId")) {
            Object v = corpo.get("plantaArquivoId");
            if (v == null) {
                sets.add("planta_arquivo_id = null");
            } else {
                UUID arquivo = v instanceof String s ? uuidOuNulo(s) : null;
                if (arquivo == null) {
                    erros.put("plantaArquivoId", "Escolha uma imagem PNG ou JPG do projeto");
                } else {
                    List<String> ext = jdbc.queryForList(
                            "select v.extensao from arquivo a join arquivo_versao v on v.arquivo_id = a.id"
                                    + " where a.id = ? and a.projeto_id = ? and a.escritorio_id = ?"
                                    + " order by v.numero desc limit 1",
                            String.class,
                            arquivo,
                            uuid,
                            u.escritorioId());
                    if (ext.isEmpty()) {
                        throw new ApiException(HttpStatus.NOT_FOUND, "arquivo_nao_encontrado");
                    }
                    if (!IMAGENS.contains(ext.get(0).toLowerCase(java.util.Locale.ROOT))) {
                        erros.put("plantaArquivoId", "Escolha uma imagem PNG ou JPG do projeto");
                    } else {
                        sets.add("planta_arquivo_id = ?");
                        args.add(arquivo);
                    }
                }
            }
        }
        Validacao.falharSeHouver(erros);
        if (!sets.isEmpty()) {
            args.add(uuid);
            args.add(u.escritorioId());
            jdbc.update(
                    "update projeto set " + String.join(", ", sets) + " where id = ? and escritorio_id = ?",
                    args.toArray());
        }
        return buscar(uuid, u.escritorioId());
    }

    private static void prazoEArea(
            Map<String, Object> corpo, Map<String, String> erros, List<String> sets, List<Object> args) {
        if (corpo.containsKey("prazo")) {
            Object v = corpo.get("prazo");
            LocalDate dia = null;
            boolean ok = v == null;
            if (v instanceof String s) {
                try {
                    dia = LocalDate.parse(s.trim());
                    ok = true;
                } catch (java.time.format.DateTimeParseException e) {
                    ok = false;
                }
            }
            if (ok) {
                sets.add("prazo = ?");
                args.add(dia);
            } else {
                erros.put("prazo", "Informe uma data válida");
            }
        }
        if (corpo.containsKey("areaM2")) {
            Object v = corpo.get("areaM2");
            java.math.BigDecimal area = null;
            boolean ok = v == null;
            if (v instanceof Number n) {
                area = new java.math.BigDecimal(n.toString());
                ok = area.signum() > 0
                        && area.stripTrailingZeros().scale() <= 2
                        && area.compareTo(new java.math.BigDecimal("99999999.99")) <= 0;
            }
            if (ok) {
                sets.add("area_m2 = ?");
                args.add(area);
            } else {
                erros.put("areaM2", "Informe uma área maior que zero, com até 2 casas decimais");
            }
        }
    }

    private static void texto(
            Map<String, Object> corpo,
            String campo,
            int max,
            String msg,
            Map<String, String> erros,
            List<String> sets,
            List<Object> args) {
        if (!corpo.containsKey(campo)) {
            return;
        }
        Object v = corpo.get(campo);
        if (v != null && !(v instanceof String)) {
            erros.put(campo, msg);
            return;
        }
        String t = v == null ? "" : ((String) v).trim();
        if (t.length() > max) {
            erros.put(campo, msg);
            return;
        }
        boolean marco = campo.equals("marcoRotulo");
        sets.add((marco ? "marco_rotulo" : campo) + " = ?");
        args.add(t.isEmpty() ? (marco ? "Entrega" : null) : t);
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
        exigirAtivo(existente);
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

    @PostMapping(value = "/api/projetos/{id}/voltar", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> voltar(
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
        exigirAtivo(existente);
        if (!atual.name().equals(existente.get("etapa"))) {
            throw new ApiException(HttpStatus.CONFLICT, "etapa_desatualizada");
        }
        Etapa anterior = atual.anterior();
        if (anterior == null) {
            throw new ApiException(HttpStatus.CONFLICT, "primeira_etapa");
        }
        int n = jdbc.update(
                "update projeto set etapa = ? where id = ? and escritorio_id = ? and etapa = ? and arquivado_em is null",
                anterior.name(),
                uuid,
                u.escritorioId(),
                atual.name());
        if (n == 0) {
            throw new ApiException(HttpStatus.CONFLICT, "etapa_desatualizada");
        }
        return buscar(uuid, u.escritorioId());
    }

    @PostMapping("/api/projetos/{id}/arquivar")
    public Map<String, Object> arquivar(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        UUID uuid = uuidOuNulo(id);
        if (uuid == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "projeto_nao_encontrado");
        }
        servico.arquivar(uuid, u.escritorioId());
        return buscar(uuid, u.escritorioId());
    }

    @PostMapping("/api/projetos/{id}/restaurar")
    public Map<String, Object> restaurar(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        UUID uuid = uuidOuNulo(id);
        if (uuid == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "projeto_nao_encontrado");
        }
        servico.restaurar(uuid, u.escritorioId());
        return buscar(uuid, u.escritorioId());
    }
}
