package com.archmind.instagram;

import com.archmind.acesso.ApiException;
import com.archmind.acesso.UsuarioLogado;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ConexaoController {

    private final ConexaoInstagram conexao;

    public ConexaoController(ConexaoInstagram conexao) {
        this.conexao = conexao;
    }

    @PostMapping("/api/instagram/conexao/iniciar")
    public Map<String, Object> iniciar(@AuthenticationPrincipal UsuarioLogado u) {
        return Map.of("url", conexao.iniciar(u.escritorioId()));
    }

    /** Pública (a Meta devolve o navegador para cá): só age com um state de uso único, ver SegurancaConfig. */
    @GetMapping("/api/instagram/conexao/retorno")
    public ResponseEntity<Void> retorno(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String error) {
        String destino = conexao.retorno(code, state, error);
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, destino)
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .build();
    }

    @PostMapping(value = "/api/instagram/conexao/token", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> token(@AuthenticationPrincipal UsuarioLogado u, @RequestBody Map<String, Object> corpo) {
        String token = corpo.get("token") instanceof String s ? s.trim() : "";
        if (token.isEmpty() || token.length() > 2000) {
            throw ApiException.invalido(Map.of("token", "Cole o token (até 2000 caracteres)"));
        }
        return conexao.colarToken(u.escritorioId(), token);
    }

    @PostMapping(value = "/api/instagram/conexao/escolher", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> escolher(@AuthenticationPrincipal UsuarioLogado u, @RequestBody Map<String, Object> corpo) {
        String id = corpo.get("id") instanceof String s ? s.trim() : "";
        if (id.isEmpty()) {
            throw ApiException.invalido(Map.of("id", "Escolha uma das contas da lista"));
        }
        return conexao.escolher(u.escritorioId(), id);
    }

    @PostMapping("/api/instagram/conexao/atualizar")
    public Map<String, Object> atualizar(@AuthenticationPrincipal UsuarioLogado u) {
        return conexao.atualizar(u.escritorioId());
    }

    @DeleteMapping("/api/instagram/conexao")
    public ResponseEntity<Void> desconectar(@AuthenticationPrincipal UsuarioLogado u) {
        conexao.desconectar(u.escritorioId());
        return ResponseEntity.noContent().build();
    }
}
