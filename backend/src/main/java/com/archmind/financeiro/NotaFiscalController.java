package com.archmind.financeiro;

import com.archmind.acesso.ApiException;
import com.archmind.acesso.UsuarioLogado;
import com.archmind.arquivos.Armazenamento;
import com.archmind.arquivos.TiposDeArquivo;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** Nota fiscal emitida fora do Archmind e registrada à mão (número e PDF opcional). */
@RestController
public class NotaFiscalController {

    private static final Logger LOG = LoggerFactory.getLogger(NotaFiscalController.class);

    static final long LIMITE_BYTES = 50L * 1024 * 1024;
    static final int NUMERO_MAXIMO = 30;
    static final Duration VALIDADE_LINK = Duration.ofMinutes(5);
    static final String MSG_NUMERO = "Informe o número da nota (até 30 caracteres)";

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final Clock clock;
    private final Armazenamento armazenamento;

    public NotaFiscalController(JdbcTemplate jdbc, TransactionTemplate tx, Clock clock, Armazenamento armazenamento) {
        this.jdbc = jdbc;
        this.tx = tx;
        this.clock = clock;
        this.armazenamento = armazenamento;
    }

    private static UUID contaOu404(String id) {
        try {
            return UUID.fromString(id);
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new ApiException(HttpStatus.NOT_FOUND, "conta_nao_encontrada");
        }
    }

    private void exigirConta(UUID conta, UUID esc) {
        Integer n = jdbc.queryForObject(
                "select count(*) from conta where id = ? and escritorio_id = ?", Integer.class, conta, esc);
        if (n == null || n == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, "conta_nao_encontrada");
        }
    }

    private static boolean comecaComPdf(MultipartFile pdf) {
        try (InputStream in = pdf.getInputStream()) {
            byte[] cab = in.readNBytes(4);
            return cab.length == 4 && cab[0] == '%' && cab[1] == 'P' && cab[2] == 'D' && cab[3] == 'F';
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @PostMapping(value = "/api/contas/{id}/nota", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> registrar(
            @AuthenticationPrincipal UsuarioLogado u,
            @PathVariable String id,
            @RequestParam(name = "numero", required = false) String numeroBruto,
            @RequestParam(name = "pdf", required = false) MultipartFile pdf) {
        UUID conta = contaOu404(id);
        UUID esc = u.escritorioId();
        exigirConta(conta, esc);

        Map<String, String> erros = new LinkedHashMap<>();
        String numero = numeroBruto == null ? "" : numeroBruto.trim();
        if (numero.isEmpty() || numero.length() > NUMERO_MAXIMO) {
            erros.put("numero", MSG_NUMERO);
        }
        boolean temPdf = pdf != null && !pdf.isEmpty();
        if (temPdf) {
            String nome = pdf.getOriginalFilename();
            if (pdf.getSize() > LIMITE_BYTES) {
                erros.put("pdf", "O PDF passa do limite");
            } else if (nome == null || !"pdf".equals(TiposDeArquivo.extensao(nome.strip())) || !comecaComPdf(pdf)) {
                erros.put("pdf", "Envie um arquivo PDF");
            }
        }
        if (!erros.isEmpty()) {
            throw ApiException.invalido(erros);
        }

        String chave = null;
        if (temPdf) {
            chave = esc + "/notas/" + conta + "/" + UUID.randomUUID();
            armazenamento.gravar(
                    chave,
                    () -> {
                        try {
                            return pdf.getInputStream();
                        } catch (IOException e) {
                            throw new UncheckedIOException(e);
                        }
                    },
                    pdf.getSize(),
                    "application/pdf",
                    "inline");
        }
        String chaveFinal = chave;
        String numeroFinal = numero;
        try {
            tx.executeWithoutResult(status -> inserir(conta, esc, numeroFinal, chaveFinal));
        } catch (RuntimeException e) {
            if (chaveFinal != null) {
                try {
                    armazenamento.apagar(chaveFinal);
                } catch (RuntimeException ignorada) {
                    LOG.warn("Não foi possível apagar o PDF órfão {}: {}", chaveFinal, ignorada.toString());
                }
            }
            throw e;
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(buscarNota(conta, esc));
    }

    private void inserir(UUID conta, UUID esc, String numero, String chave) {
        List<Object[]> linha = jdbc.query(
                "select escritorio_id, tipo, baixa_em from conta where id = ? and escritorio_id = ? for update",
                (rs, n) -> new Object[] {rs.getObject("escritorio_id", UUID.class), rs.getString("tipo"), rs.getObject("baixa_em")},
                conta,
                esc);
        if (linha.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "conta_nao_encontrada");
        }
        Object[] c = linha.get(0);
        if (!"RECEBER".equals(c[1]) || c[2] == null) {
            throw new ApiException(HttpStatus.CONFLICT, "nota_nao_permitida");
        }
        Integer ja = jdbc.queryForObject(
                "select count(*) from nota_fiscal where conta_id = ?", Integer.class, conta);
        if (ja != null && ja > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "nota_nao_permitida");
        }
        jdbc.update(
                "insert into nota_fiscal (id, escritorio_id, conta_id, numero, pdf_chave, registrada_em)"
                        + " values (?, ?, ?, ?, ?, ?)",
                UUID.randomUUID(),
                c[0],
                conta,
                numero,
                chave,
                OffsetDateTime.now(clock));
    }

    private Map<String, Object> buscarNota(UUID conta, UUID esc) {
        return jdbc.query(
                        "select numero, registrada_em, pdf_chave from nota_fiscal where conta_id = ? and escritorio_id = ?",
                        (rs, n) -> {
                            Map<String, Object> m = new LinkedHashMap<>();
                            m.put("numero", rs.getString("numero"));
                            m.put(
                                    "registradaEm",
                                    rs.getObject("registrada_em", OffsetDateTime.class)
                                            .toInstant()
                                            .toString());
                            m.put("temPdf", rs.getString("pdf_chave") != null);
                            return m;
                        },
                        conta,
                        esc)
                .stream()
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "nota_nao_encontrada"));
    }

    @DeleteMapping("/api/contas/{id}/nota")
    public ResponseEntity<Void> desfazer(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        UUID conta = contaOu404(id);
        UUID esc = u.escritorioId();
        String chave = tx.execute(status -> {
            List<String[]> r = jdbc.query(
                    "select pdf_chave from nota_fiscal where conta_id = ? and escritorio_id = ? for update",
                    (rs, n) -> new String[] {rs.getString("pdf_chave")},
                    conta,
                    esc);
            if (r.isEmpty()) {
                throw new ApiException(HttpStatus.NOT_FOUND, "nota_nao_encontrada");
            }
            jdbc.update("delete from nota_fiscal where conta_id = ? and escritorio_id = ?", conta, esc);
            return r.get(0)[0];
        });
        if (chave != null) {
            try {
                armazenamento.apagar(chave);
            } catch (RuntimeException e) {
                LOG.warn("Não foi possível apagar o PDF {}: {}", chave, e.toString());
            }
        }
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/contas/{id}/nota/pdf/link")
    public Map<String, Object> link(@AuthenticationPrincipal UsuarioLogado u, @PathVariable String id) {
        UUID conta = contaOu404(id);
        List<String[]> r = jdbc.query(
                "select pdf_chave from nota_fiscal where conta_id = ? and escritorio_id = ?",
                (rs, n) -> new String[] {rs.getString("pdf_chave")},
                conta,
                u.escritorioId());
        if (r.isEmpty() || r.get(0)[0] == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "pdf_nao_encontrado");
        }
        String url = armazenamento.linkDeLeitura(r.get(0)[0], VALIDADE_LINK, "application/pdf", "inline");
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("url", url);
        return m;
    }
}
