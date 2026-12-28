# Grill: 029 - Financeiro igual ao protótipo

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 008 (contas) e 024 (janela "Novo" e botão do topo), entregues. A 025 já trouxe `FinanceiroProjeto`, que lê as mesmas contas. Nada fica pendente.
- **Insumos externos:** nenhum.

## Perguntas

### Q1 - Como guardar o "de quem ou para quem"?

- **A (recomendada):** coluna nova `contraparte` (texto, nula) em `conta`; a API devolve `nome` já resolvido (R1 da spec).
- **B:** reaproveitar `descricao` e criar outra para o "do que se trata".
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (muda o sentido de dado já gravado).

### Q2 - O campo é obrigatório?

- **A (recomendada):** obrigatório só no formulário; a API aceita sem ele, para contas antigas e chamadas existentes.
- **B:** obrigatório também na API.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (quebra clientes e testes atuais sem ganho).

### Q3 - O que acontece com "Excluir", que o protótipo não mostra?

- **A (recomendada):** fica como texto discreto na linha, com confirmação.
- **B:** sai da tela.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (ela perderia o único jeito de apagar conta lançada por engano).

### Q4 - "Registrar pagamento" muda para "Marcar como paga"?

- **A (recomendada):** sim, conforme o roadmap, só no texto; a API não muda.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: manter "Registrar pagamento".

## Riscos

- **K1:** `financeiro.spec.ts`, `ContasTest` e `novo.spec.ts` usam "Registrar pagamento", o resumo de vencidas e o formulário antigo. Atualizar na mesma task, sem enfraquecer.
- **K2:** `FinanceiroProjeto.tsx` e `dadosPainel.ts` leem `Conta`; o campo novo é aditivo e não os quebra, mas o tipo `Conta` é compartilhado.
- **K3:** `resumo` em `dinheiro.ts` pode ficar sem uso na tela; remover só o que não for usado (o painel e os avisos usam `emAtraso`).
