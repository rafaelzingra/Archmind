package com.archmind;

import org.junit.jupiter.api.BeforeAll;
import org.testcontainers.DockerClientFactory;

public abstract class BaseDeTesteComDocker {

    @BeforeAll
    static void exigirDocker() {
        verificarDocker(DockerClientFactory.instance().isDockerAvailable());
    }

    public static void verificarDocker(boolean disponivel) {
        if (!disponivel) {
            throw new IllegalStateException("Docker não está ligado");
        }
    }
}
