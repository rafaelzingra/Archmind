package com.archmind.instagram;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.junit.jupiter.api.Test;

class CifraTokenTest {

    private static final String CHAVE = Base64.getEncoder().encodeToString("0123456789abcdef0123456789abcdef".getBytes());
    private static final String OUTRA = Base64.getEncoder().encodeToString("fedcba9876543210fedcba9876543210".getBytes());

    private static CifraToken com(String chave) {
        return new CifraToken(new MetaConfig("app", "segredo", "http://x", chave));
    }

    @Test
    void idaEVolta() {
        CifraToken c = com(CHAVE);
        byte[] a = c.cifrar("EAAG-token-secreto");
        assertEquals("EAAG-token-secreto", c.decifrar(a));
        assertFalse(new String(a, StandardCharsets.ISO_8859_1).contains("secreto"));
        // IV novo a cada gravação: o mesmo texto cifra diferente
        assertNotEquals(java.util.Arrays.toString(a), java.util.Arrays.toString(c.cifrar("EAAG-token-secreto")));
    }

    @Test
    void adulteracaoEChaveErradaFalham() {
        CifraToken c = com(CHAVE);
        byte[] a = c.cifrar("token");
        byte[] mexido = a.clone();
        mexido[mexido.length - 1] ^= 1;
        assertThrows(IllegalStateException.class, () -> c.decifrar(mexido));
        assertThrows(IllegalStateException.class, () -> com(OUTRA).decifrar(a));
        assertArrayEquals(a, a);
    }

    @Test
    void semChaveOuComChaveQueNaoTem32BytesNaoCifra() {
        assertThrows(IllegalStateException.class, () -> com("").cifrar("x"));
        assertThrows(IllegalStateException.class, () -> com("curta").cifrar("x"));
        assertThrows(
                IllegalStateException.class,
                () -> com(Base64.getEncoder().encodeToString(new byte[16])).cifrar("x"));
        assertEquals(java.util.List.of("INSTAGRAM_TOKEN_CHAVE"), new MetaConfig("a", "b", "", "curta").faltando());
    }
}
