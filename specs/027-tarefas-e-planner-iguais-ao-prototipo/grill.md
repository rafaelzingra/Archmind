# Grill: 027 - Tarefas e planner iguais ao protótipo

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 006 (tarefas e planner, entregue) e 024 (janela comum, "Novo" e aviso "Salvo", entregue). Nada fica pendente.
- **Insumos externos:** nenhum.

## Perguntas

### Q1 - O que "editar" significa ao abrir a tarefa?

A 006 só altera dia e estado; o protótipo não mostra edição.

- **A (recomendada):** a janela edita título e dia, mostra o projeto sem permitir trocar, e exclui. O servidor passa a aceitar `titulo` no PATCH.
- **B:** só dia e exclusão (sem mudar o servidor).
- **C:** editar também o projeto.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (a janela ficaria sem "editar" de verdade), C (fora do objetivo, e exige regra de projeto inexistente).

### Q2 - Como confirmar a exclusão?

- **A (recomendada):** confirmação dentro da janela (substitui o `window.confirm`, frágil e fora do padrão da 024).
- **B:** manter `window.confirm`.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (diálogo do navegador destoa do protótipo).

### Q3 - Onde ficam as concluídas?

O protótipo mostra a concluída no grupo do dia, riscada.

- **A (recomendada):** no grupo do dia, riscada, como no protótipo; fora da contagem.
- **B:** manter o grupo "Concluídas".
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (diverge do protótipo).

### Q4 - Concluída com dia atrasado ou sem dia?

- **A (recomendada):** segue o dia: concluída de dia passado fica em "Hoje" sem destaque de atraso (só a aberta é atrasada); sem dia, em "Sem dia".
- **B:** concluída sai da lista depois de um tempo.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (regra nova, perde histórico visível).

### Q5 - Sábado e domingo no planner?

- **A (recomendada):** sem coluna, como no protótipo; a tarefa continua na lista e a janela permite mudar o dia.
- **B:** mostrar as colunas quando houver tarefa (como na 026).
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (o roadmap pede segunda a sexta e "Sem dia" numa linha; a tarefa ficaria alcançável só pela lista, o que é aceitável).

## Riscos

- **K1:** `tarefas.spec.ts` e `novo.spec.ts` usam "Atrasadas", "Concluídas", "Excluir" direto na linha, sete dias e `window.confirm`. Atualizar na mesma task, sem enfraquecer o que verificam.
- **K2:** o `Linha` e `Acoes` de `Tarefas.tsx` são usados pelo planner; mexer nos dois juntos.
