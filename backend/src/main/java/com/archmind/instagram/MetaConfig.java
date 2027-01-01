package com.archmind.instagram;

import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** O cadastro do aplicativo na Meta e a chave de cifra do token, vindos do ambiente (nunca do código). */
@Component
public class MetaConfig {

    private final String appId;
    private final String appSecret;
    private final String redirectUri;
    private final String chave;

    public MetaConfig(
            @Value("${archmind.meta.app-id:}") String appId,
            @Value("${archmind.meta.app-secret:}") String appSecret,
            @Value("${archmind.meta.redirect-uri:}") String redirectUri,
            @Value("${archmind.instagram.token-chave:}") String chave) {
        this.appId = appId.trim();
        this.appSecret = appSecret.trim();
        this.redirectUri = redirectUri.trim();
        this.chave = chave.trim();
    }

    public String appId() {
        return appId;
    }

    public String appSecret() {
        return appSecret;
    }

    public String redirectUri() {
        return redirectUri;
    }

    /** Chave de 32 bytes em base64, ou nulo se faltar ou não decodificar em 32 bytes. */
    public byte[] chave() {
        if (chave.isEmpty()) {
            return null;
        }
        try {
            byte[] k = Base64.getDecoder().decode(chave);
            return k.length == 32 ? k : null;
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    /** Nomes das variáveis do ambiente que faltam. */
    public List<String> faltando() {
        List<String> f = new ArrayList<>();
        if (appId.isEmpty()) {
            f.add("META_APP_ID");
        }
        if (appSecret.isEmpty()) {
            f.add("META_APP_SECRET");
        }
        if (chave() == null) {
            f.add("INSTAGRAM_TOKEN_CHAVE");
        }
        return f;
    }

    public boolean configurado() {
        return faltando().isEmpty();
    }
}
