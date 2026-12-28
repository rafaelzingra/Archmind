package com.archmind.arquivos;

import com.archmind.acesso.ApiException;
import com.archmind.acesso.UsuarioLogado;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class ArquivoController {

    static final long LIMITE_BYTES = 50L * 1024 * 1024;
    static final int NOME_MAXIMO = 200;
    static final Duration VALIDADE_LINK = Duration.ofMinutes(5);
    private static final int TENTATIVAS = 3;

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final Clock clock;
    private final Armazenamento armazenamento;

    public ArquivoController(JdbcTemplate jdbc, TransactionTemplate tx, Clock clock, Armazenamento armazenamento) {
        this.jdbc = jdbc;
        this.tx = tx;
        this.clock = clock;
        this.armazenamento = armazenamento;
    }

    private static UUID uuidOuNulo(String s) {
        try {
            return UUID.fromString(s);
        } catch (IllegalArgumentException | NullPointerException e) {
            return null;
        }
    }

    private UUID projetoDoEscritorio(String id, UUID escritorio) {
        UUID uuid = uuidOuNulo(id);
        Integer n = uuid == null
                ? 0
                : jdbc.queryForObject(
                        "select count(*) from projeto where id = ? and escritorio_id = ?",
                        Integer.class,
                        uuid,
                        escritorio);
        if (n == null || n == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, "projeto_nao_encontrado");
        }
        return uuid;
    }

    private static boolean nomeInvalido(String nome) {
        if (nome == null || nome.isBlank() || nome.length() > NOME_MAXIMO) {
            return true;
        }
        for (int i = 0; i < nome.length(); i++) {
            char c = nome.charAt(i);
            if (c == '/' || c == '\\' || c < 0x20 || c == 0x7F) {
                return true;
            }
        }
        return false;
    }

    private List<Map<String, Object>> montar(UUID projeto, UUID escritorio, UUID arquivoOuNulo) {
        List<Map<String, Object>> arquivos = new ArrayList<>();
        Map<UUID, Map<String, Object>> porId = new LinkedHashMap<>();
        jdbc.query(
                "select id, nome from arquivo where projeto_id = ? and escritorio_id = ?"
                        + (arquivoOuNulo == null ? "" : " and id = ?")
                        + " order by lower(nome), nome",
                rs -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    UUID id = rs.getObject("id", UUID.class);
                    m.put("id", id);
                    m.put("nome", rs.getString("nome"));
                    m.put("versaoAtual", 0);
                    m.put("versoes", new ArrayList<Map<String, Object>>());
                    porId.put(id, m);
                    arquivos.add(m);
                },
                arquivoOuNulo == null
                        ? new Object[] {projeto, escritorio}
                        : new Object[] {projeto, escritorio, arquivoOuNulo});
        if (arquivos.isEmpty()) {
            return arquivos;
        }
        jdbc.query(
                """
                select v.arquivo_id, v.numero, v.tamanho, v.extensao, v.criado_em, u.id as u_id, u.nome as u_nome
                from arquivo_versao v
                join arquivo a on a.id = v.arquivo_id
                join usuario u on u.id = v.enviado_por
                where a.projeto_id = ? and a.escritorio_id = ?
                order by v.numero desc
                """,
                rs -> {
                    Map<String, Object> a = porId.get(rs.getObject("arquivo_id", UUID.class));
                    if (a == null) {
                        return;
                    }
                    Map<String, Object> autor = new LinkedHashMap<>();
                    autor.put("id", rs.getObject("u_id", UUID.class));
                    autor.put("nome", rs.getString("u_nome"));
                    Map<String, Object> v = new LinkedHashMap<>();
                    v.put("numero", rs.getInt("numero"));
                    v.put("tamanho", rs.getLong("tamanho"));
                    v.put("enviadoPor", autor);
                    v.put(
                            "criadoEm",
                            rs.getObject("criado_em", OffsetDateTime.class)
                                    .toInstant()
                                    .toString());
                    v.put("abreNaTela", TiposDeArquivo.abreNaTela(rs.getString("extensao")));
                    @SuppressWarnings("unchecked")
                    List<Map<String, Object>> versoes = (List<Map<String, Object>>) a.get("versoes");
                    if (versoes.isEmpty()) {
                        a.put("versaoAtual", v.get("numero"));
                    }
                    versoes.add(v);
                },
                projeto,
                escritorio);
        return arquivos;
    }

    @GetMapping("/api/projetos/{id}/arquivos")
    public List<Map<String, Object>> listar(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        UUID projeto = projetoDoEscritorio(id, u.escritorioId());
        return montar(projeto, u.escritorioId(), null);
    }

    @PostMapping(value = "/api/projetos/{id}/arquivos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> enviar(
            @AuthenticationPrincipal UsuarioLogado u,
            @PathVariable String id,
            @RequestParam(name = "arquivo", required = false) MultipartFile arquivo) {
        UUID projeto = projetoDoEscritorio(id, u.escritorioId());
        if (arquivo == null || arquivo.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "arquivo_vazio");
        }
        if (arquivo.getSize() > LIMITE_BYTES) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "arquivo_grande");
        }
        String nome = arquivo.getOriginalFilename();
        if (nomeInvalido(nome)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "nome_invalido");
        }
        nome = nome.strip();
        String extensao = TiposDeArquivo.extensao(nome);
        UUID versaoId = UUID.randomUUID();
        String chave = u.escritorioId() + "/" + projeto + "/" + versaoId;
        armazenamento.gravar(
                    chave,
                    () -> {
                        try {
                            return arquivo.getInputStream();
                        } catch (IOException e) {
                            throw new UncheckedIOException(e);
                        }
                    },
                    arquivo.getSize(),
                    TiposDeArquivo.contentType(extensao),
                    TiposDeArquivo.contentDisposition(extensao, nome));

        UUID arquivoId = null;
        for (int tentativa = 1; arquivoId == null; tentativa++) {
            try {
                String nomeFinal = nome;
                arquivoId = tx.execute(status -> registrar(
                        u, projeto, nomeFinal, versaoId, chave, extensao, arquivo.getSize()));
            } catch (DuplicateKeyException e) {
                if (tentativa >= TENTATIVAS) {
                    throw e;
                }
            }
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(montar(projeto, u.escritorioId(), arquivoId).get(0));
    }

    private UUID registrar(
            UsuarioLogado u, UUID projeto, String nome, UUID versaoId, String chave, String extensao, long tamanho) {
        OffsetDateTime agora = OffsetDateTime.now(clock);
        jdbc.update(
                "insert into arquivo (id, escritorio_id, projeto_id, nome, criado_em) values (?, ?, ?, ?, ?)"
                        + " on conflict do nothing",
                UUID.randomUUID(),
                u.escritorioId(),
                projeto,
                nome,
                agora);
        UUID arquivoId = jdbc.queryForObject(
                "select id from arquivo where projeto_id = ? and escritorio_id = ? and lower(nome) = lower(?)",
                UUID.class,
                projeto,
                u.escritorioId(),
                nome);
        Integer numero = jdbc.queryForObject(
                "select coalesce(max(numero), 0) + 1 from arquivo_versao where arquivo_id = ?",
                Integer.class,
                arquivoId);
        jdbc.update(
                "insert into arquivo_versao (id, arquivo_id, numero, nome_original, extensao, tamanho, chave,"
                        + " enviado_por, criado_em) values (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                versaoId,
                arquivoId,
                numero,
                nome,
                extensao,
                tamanho,
                chave,
                u.id(),
                agora);
        return arquivoId;
    }

    @GetMapping("/api/projetos/{id}/arquivos/{arquivoId}/versoes/{numero}/link")
    public Map<String, Object> link(
            @AuthenticationPrincipal UsuarioLogado u,
            @PathVariable String id,
            @PathVariable String arquivoId,
            @PathVariable String numero,
            @RequestParam(name = "baixar", required = false) String baixar) {
        UUID projeto = projetoDoEscritorio(id, u.escritorioId());
        UUID arquivo = uuidOuNulo(arquivoId);
        List<Map<String, Object>> achado = arquivo == null
                ? List.of()
                : jdbc.query(
                        """
                        select a.id from arquivo a
                        where a.id = ? and a.projeto_id = ? and a.escritorio_id = ?
                        """,
                        (rs, n) -> Map.<String, Object>of(),
                        arquivo,
                        projeto,
                        u.escritorioId());
        if (achado.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "arquivo_nao_encontrado");
        }
        Integer n = null;
        try {
            n = Integer.valueOf(numero);
        } catch (NumberFormatException e) {
            // 404 abaixo
        }
        List<String[]> v = n == null
                ? List.of()
                : jdbc.query(
                        "select chave, extensao, nome_original from arquivo_versao where arquivo_id = ? and numero = ?",
                        (rs, i) -> new String[] {
                            rs.getString("chave"), rs.getString("extensao"), rs.getString("nome_original")
                        },
                        arquivo,
                        n);
        if (v.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "versao_nao_encontrada");
        }
        String extensao = v.get(0)[1];
        boolean forcarDownload = "true".equals(baixar);
        String url = armazenamento.linkDeLeitura(
                v.get(0)[0],
                VALIDADE_LINK,
                forcarDownload ? "application/octet-stream" : TiposDeArquivo.contentType(extensao),
                forcarDownload
                        ? TiposDeArquivo.anexo(v.get(0)[2])
                        : TiposDeArquivo.contentDisposition(extensao, v.get(0)[2]));
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("url", url);
        r.put("expiraEm", OffsetDateTime.now(clock).plus(VALIDADE_LINK).toInstant().toString());
        r.put("abreNaTela", TiposDeArquivo.abreNaTela(extensao));
        return r;
    }
}
