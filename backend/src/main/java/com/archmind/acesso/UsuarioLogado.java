package com.archmind.acesso;

import java.util.Map;
import java.util.UUID;

public record UsuarioLogado(UUID id, UUID escritorioId, String nome, String email, String papel, String escritorio) {

    public Map<String, Object> json() {
        return Map.of("id", id, "nome", nome, "email", email, "papel", papel, "escritorio", escritorio);
    }
}
