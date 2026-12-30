package com.archmind.estudio;

import java.util.List;

/** Agentes da tela Estúdio. O arquivo de cada um, com as instruções, fica em estudio/.claude/agents/. */
public enum Agente {
    ARQUITETURA("arquitetura", "Agente de arquitetura", List.of("BRIEFING", "ESTUDO_PRELIMINAR")),
    DESIGN_3D("design-3d", "Agente de design 3D", List.of("ESTUDO_PRELIMINAR", "ANTEPROJETO", "EXECUTIVO")),
    PROJETO_EXECUTIVO("projeto-executivo", "Agente de projeto executivo", List.of("EXECUTIVO")),
    REVISAO("revisao-de-executivos", "Agente de revisão de executivos", List.of("EXECUTIVO")),
    /** Trabalha para o escritório, sem projeto: as ideias de roteiro da tela Instagram. */
    INSTAGRAM("instagram", "Agente de Instagram", List.of());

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

    /** Nome curto, para título e nome de arquivo: "Design 3D". */
    public String titulo() {
        String s = nome.replace("Agente de ", "");
        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    /** Etapas do projeto em que é a hora de chamar este agente. */
    public List<String> etapas() {
        return etapas;
    }

    /** Trabalho do escritório, pedido e conferido na tela Instagram e não no Estúdio. */
    public boolean semProjeto() {
        return this == INSTAGRAM;
    }

    /** Quem começa quando a arquiteta aprova a entrega deste agente. Nulo quando a sequência acaba aqui. */
    public Agente proximo() {
        return switch (this) {
            case ARQUITETURA -> DESIGN_3D;
            case DESIGN_3D -> PROJETO_EXECUTIVO;
            default -> null;
        };
    }

    /** Pedido que o sistema escreve quando este agente começa a partir de uma entrega aprovada. */
    public String pedidoAutomatico() {
        return switch (this) {
            case DESIGN_3D -> "3D do ambiente a partir da arquitetura aprovada";
            case PROJETO_EXECUTIVO -> "Projeto executivo a partir do design 3D aprovado";
            default -> throw new IllegalStateException(id);
        };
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
