# Review notes: 006 - Tarefas e planner

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 09d45b5

Sem achados. Escopo respeita o "Fora de escopo" da visão; dependências 003 e 002 já em develop; `escritorio_id` vem da sessão e as consultas filtram por ele (404 sem diferença para outro escritório ou id inválido); V4 é o próximo número livre; T001 a T004 cobrem US1 a US4 e C1 a C5; as sete decisões do Grill têm a marca "Decidido no modo autônomo, revisar".

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 114b949

1. screenshots/lista-celular.png e planner-celular.png: a barra inferior fixa aparece sobre o conteúdo (screenshot de página inteira) e esconde cartões → refazer os dois prints sem a sobreposição.
2. frontend/src/paginas/Tarefas.tsx (adicionarRapido, aoCriar, alterar): tarefa criada ou movida não respeita a ordem do servidor (dia asc, sem dia por último, depois criação) até recarregar → reordenar o estado local e testar.
3. Tarefas.tsx adicionarRapido: sem proteção contra envio duplo → desabilitar o botão durante o POST.
4. frontend/tests/tarefas.spec.ts: faltam testes de criar com dia, concluir/reabrir pelo planner e cancelar a exclusão.

## 2026-12-28 · Dev (agente, modo autônomo)

Commit: 4ab89d0. 1) Prints do celular refeitos sem a barra fixa. 2) `ordenar` em `dadosTarefas.ts` aplicada em criar e mover, com teste. 3) Botão Adicionar desabilitado durante o POST, com teste. 4) Testes de criar com dia, concluir/reabrir pelo planner e cancelar exclusão.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 4ab89d0

Os 4 achados da rodada 1 estão resolvidos. Escopo por escritório, contrato do Solutions e prints conferidos. Observação: `ordenar` mantém a posição atual nos empates de dia, então a ordem dentro do mesmo dia pode divergir da do servidor até recarregar (caso raro).
