package com.archmind.instagram;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;

/** AES-GCM com IV aleatório por gravação, guardado na frente do texto cifrado. */
@Component
public class CifraToken {

    private static final int IV = 12;
    private static final int TAG_BITS = 128;

    private final MetaConfig config;
    private final SecureRandom azar = new SecureRandom();

    public CifraToken(MetaConfig config) {
        this.config = config;
    }

    public byte[] cifrar(String texto) {
        byte[] chave = chaveOuFalha();
        try {
            byte[] iv = new byte[IV];
            azar.nextBytes(iv);
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(chave, "AES"), new GCMParameterSpec(TAG_BITS, iv));
            byte[] cifrado = c.doFinal(texto.getBytes(StandardCharsets.UTF_8));
            byte[] saida = Arrays.copyOf(iv, IV + cifrado.length);
            System.arraycopy(cifrado, 0, saida, IV, cifrado.length);
            return saida;
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Não foi possível cifrar o token");
        }
    }

    public String decifrar(byte[] dados) {
        byte[] chave = chaveOuFalha();
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(
                    Cipher.DECRYPT_MODE,
                    new SecretKeySpec(chave, "AES"),
                    new GCMParameterSpec(TAG_BITS, Arrays.copyOfRange(dados, 0, IV)));
            return new String(c.doFinal(dados, IV, dados.length - IV), StandardCharsets.UTF_8);
        } catch (GeneralSecurityException | RuntimeException e) {
            throw new IllegalStateException("Não foi possível decifrar o token");
        }
    }

    private byte[] chaveOuFalha() {
        byte[] chave = config.chave();
        if (chave == null) {
            throw new IllegalStateException("Falta a chave de cifra do token");
        }
        return chave;
    }
}
