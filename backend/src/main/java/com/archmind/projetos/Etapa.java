package com.archmind.projetos;

public enum Etapa {
    BRIEFING,
    ESTUDO_PRELIMINAR,
    ANTEPROJETO,
    EXECUTIVO,
    OBRA;

    public Etapa proxima() {
        return ordinal() + 1 < values().length ? values()[ordinal() + 1] : null;
    }

    public Etapa anterior() {
        return ordinal() > 0 ? values()[ordinal() - 1] : null;
    }

    public static Etapa de(String codigo) {
        for (Etapa e : values()) {
            if (e.name().equals(codigo)) {
                return e;
            }
        }
        return null;
    }
}
