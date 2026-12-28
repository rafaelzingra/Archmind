package com.archmind.estudio;

import java.util.List;

/** Agentes da tela Estúdio. O arquivo de cada um, com as instruções, fica em estudio/.claude/agents/. */
public enum Agente {
    ARQUITETURA("arquitetura", "Agente de arquitetura", List.of("BRIEFING", "ESTUDO_PRELIMINAR")),
    DESIGN_3D("design-3d", "Agente de design 3D", List.of("ESTUDO_PRELIMINAR", "ANTEPROJETO")),
    MARCENARIA("marcenaria", "Agente de marcenaria", List.of("ANTEPROJETO", "EXECUTIVO")),
    PROJETO_EXECUTIVO("projeto-executivo", "Agente de projeto executivo", List.of("EXECUTIVO")),
    REVISAO("revisao-de-executivos", "Agente de revisão de executivos", List.of("EXECUTIVO"));

    private final String id;
    private final String nome;
    private final List<String> etapas;

    Agente(String id, String nome, List<String> etapas) {
        this.id = id;
        this.nome = nome;
        this.etapas = etapas;
    }

    public String id() {
        return id;
    }

    public String nome() {
        return nome;
    }

    /** Etapas do projeto em que é a hora de chamar este agente. */
    public List<String> etapas() {
        return etapas;
    }

    public static Agente de(String id) {
        for (Agente a : values()) {
            if (a.id.equals(id)) {
                return a;
            }
        }
        return null;
    }
}
