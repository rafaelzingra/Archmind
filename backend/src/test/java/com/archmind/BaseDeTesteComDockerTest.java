package com.archmind;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

class BaseDeTesteComDockerTest {

    @Test
    void semDockerFalhaComMensagemClara() {
        IllegalStateException e =
                assertThrows(IllegalStateException.class, () -> BaseDeTesteComDocker.verificarDocker(false));
        assertEquals("Docker não está ligado", e.getMessage());
    }

    @Test
    void comDockerNaoFalha() {
        assertDoesNotThrow(() -> BaseDeTesteComDocker.verificarDocker(true));
    }
}
