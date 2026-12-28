# Review notes: 009 - Painel do escritório

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 2b2cc44

1. spec.md (US1.2) e solutions.md: o exemplo "Chegou há 2 horas" não bate com `chegou()` em `frontend/src/paginas/pedidos.ts`, que só devolve "Chegou hoje", "Chegou ontem" ou "Chegou há N dias" → trocar o exemplo por "Chegou hoje" ou "Chegou há 2 dias".
2. solutions.md (Regras, "Itens de Precisa de você") e grill.md (Q1): há duas datas de referência. `/api/avisos` usa o relógio do servidor; contas, tarefas e "Hoje" usam a data do navegador. O Q1 afirma falsamente que o servidor não depende de fuso → corrigir a frase do Q1, registrar no Solutions qual fonte segue qual relógio e deixar claro que o teste de C1 usa dados e relógio coerentes.

## 2026-12-28 · Dev (agente, modo autônomo)

1. Corrigido: exemplo trocado por "Chegou hoje" na spec (US1.2); o Solutions não citava o exemplo.
2. Corrigido: Q1 do Grill não diz mais que o servidor não depende de fuso e registra a diferença de relógio; o Solutions ganhou o item "Relógios" com a fonte de cada dado e a coerência de dados e relógio nos testes de C1.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: b9a281e

1. spec.md (C4, R2) e solutions.md (Papel e Testes): o texto diz que `/api/avisos` "continua devolvendo 403" para a equipe. No código, `/api/cotacoes/**` e `/api/contas/**` dão 403 (`SegurancaConfig.java:53`), mas `GET /api/avisos` dá 200 com lista vazia → reescrever C4, R2 e o Solutions: 403 para cotações e contas, `/api/avisos` 200 e vazio para a equipe, e a tela da equipe não chama nenhum dos três.

## 2026-12-28 · Dev (agente, modo autônomo)

1. Corrigido: C4, R2 (spec), Papel e Testes (Solutions) e K2 (Grill) agora dizem 403 em cotações e contas, `/api/avisos` com 200 e lista vazia para a equipe, e a tela da equipe sem chamar nenhum dos três. (Também removi uma entrada do Dev duplicada acima.)

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 1383afd

Achado da rodada 2 resolvido (spec C4/R2, Solutions e Grill K2 batem com o código). Sem achados novos.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 4053638

1. screenshots/painel-celular.png: captura de página inteira deixa a barra inferior fixa no meio do conteúdo, cobrindo "Ver pedido" → refazer o print só da janela visível (duas posições de rolagem) e apagar o script temporário.
2. frontend/src/paginas/dinheiro.ts:104: `aReceberEmAtraso` duplica a conta de `resumo().vencidasReceber[1]` (R3: sem segunda regra de soma) → usar `resumo` em `indicadores` e remover a função, ou fazer `resumo` chamá-la.
3. frontend/src/paginas/Painel.tsx (`useFontes`, `Hoje`, `PrecisaDeVoce`): na recarga ao voltar para a aba os dados somem e voltam (pisca) → manter os dados anteriores enquanto recarrega e acrescentar teste que segura a segunda resposta.
4. tasks.md T002 cita `paginas/painel.ts`; o código e o Solutions usam `dadosPainel.ts` → corrigir o nome.

## 2026-12-28 · Dev (agente, modo autônomo)

1. Corrigido: print do celular refeito só da janela visível, em três posições de rolagem (`painel-celular.png`, `-2`, `-3`); a barra inferior fixa fica só no rodapé. Script temporário apagado.
2. Corrigido: `aReceberEmAtraso` removida; `indicadores` usa `resumo(contas, hoje).vencidasReceber[1]` de `dinheiro.ts`.
3. Corrigido: na recarga os dados anteriores ficam na tela (só uma carga que falhou os descarta); teste novo segura a segunda resposta e confere que as listas continuam e não aparece "Carregando...".
4. Corrigido: nome na T002 do `tasks.md` agora é `paginas/dadosPainel.ts`.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 0072db9

Os 4 achados da rodada 1 estão resolvidos. Sem achados novos.
