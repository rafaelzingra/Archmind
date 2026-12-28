# Grill: 026 - Agenda igual ao protótipo

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 005 (agenda, entregue) e 024 (janela comum, "Novo", local do compromisso e aviso "Salvo", entregue). Nada fica pendente.
- **Insumos externos:** nenhum.

## Perguntas

### Q1 - Como o tipo "Obra" aparece sem mudar o servidor?

- **A (recomendada):** só o rótulo: `VISITA` é mostrado como "Obra" (já previsto na Q6 da 024).
- **B:** criar o valor `OBRA` na API e migrar os dados.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (migration e quebra de contrato sem ganho visível).

### Q2 - O que a janela do compromisso faz com editar e excluir?

O protótipo não tem edição, mas a 005 entregou editar, excluir e conflito de horário.

- **A (recomendada):** a janela segue o protótipo e ganha um atalho "Editar compromisso" para a página atual.
- **B:** remover a página de edição.
- **C:** levar a edição toda para a janela.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (perde editar e excluir), C (maior que o objetivo da feature).

### Q3 - Como mostrar o orçamento a enviar?

Hoje é um item "Orçamento" separado; no protótipo é um prazo.

- **A (recomendada):** vira prazo no topo do dia, "Prazo Orçamento de <solicitante>", ainda levando à cotação.
- **B:** manter o item "Orçamento".
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (diverge do protótipo).

### Q4 - Texto do prazo de projeto?

- **A (recomendada):** "Prazo <etapa>, <projeto>", usando a etapa que a API já devolve.
- **B:** manter só "Prazo <projeto>".
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (perde a etapa que o protótipo mostra).

### Q5 - No celular, o que acontece com o fim de semana e as horas?

- **A (recomendada):** mesma regra do computador (dia só com algo); a lista não tem horas, só o horário de cada compromisso.
- **B:** sempre sete dias no celular.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (diverge do protótipo e da decisão do roadmap).

## Riscos

- **K1:** `agenda.spec.ts` e `novo.spec.ts` usam "Visita", "Orçamento", sete dias e a navegação por clique no link do compromisso. Atualizar na mesma task, sem enfraquecer o que verificam.
- **K2:** arrastar com HTML5 em teste é frágil; cobrir com eventos de arrastar do Playwright e deixar o caminho "janela" como prova principal da mudança de dia.
