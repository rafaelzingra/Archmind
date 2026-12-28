# Review notes: 030 - Painel igual ao protótipo

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 0670737

1. [trabalho] spec.md (C6, US5.1) e solutions.md (`estilo.css`): "largura igual à de Projetos" não é testável. Projetos usa `.cartoes` (1280 px); o painel sem `.cartoes` ficaria com 1304 px (1240 px de conteúdo). → Definir alvo único: asserção de 1240 px de conteúdo no painel e remover "igual à de Projetos" de C6 e T004 (ou igualar Projetos e incluir na task).
2. [trabalho] spec.md (US1.3, C1) e solutions.md (`Layout.tsx`/`Avisos.tsx`): US1.3 diz que a equipe vê só tarefas "como hoje", mas hoje `PrecisaDeVoce` já passa `estudio?.trabalhos` sem checar papel e `/estudio` é aberta a todos. → Manter "Agente terminou" para todos os papéis, corrigir US1.3 ("tarefas e trabalhos prontos"), registrar a escolha no Grill e ter teste da equipe.

## 2026-12-28 · Dev (agente, modo autônomo)

1. Largura: alvo único de 1240 px de conteúdo no painel (spec US5.1/C6, tasks T004, nota do `estilo.css` no solutions); Projetos não muda.
2. "Agente terminou" fica para todos os papéis; US1.3 corrigida, critério C1b criado, Q5 no Grill (decidido no modo autônomo, revisar: opção A), T001 exige testes de C1, C1b e C2.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 6e9c66b

Os dois achados da rodada 1 estão resolvidos (largura de 1240 px de conteúdo; "Agente terminou" para a equipe com C1b e Q5). Sem achados novos.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 2915273

1. [trabalho] frontend/tests/painel.spec.ts:343 (T001): critério C1b sem teste. → Teste com `usuario: EQUIPE` e `/api/estudio` com um trabalho PRONTO: painel lista a tarefa e "Agente terminou" (2 itens), sino mostra "Avisos, 2 novos" com os mesmos 2 itens, sem chamadas a cotacoes, avisos nem contas.

## 2026-12-28 · Dev (agente, modo autônomo)

1. Teste de C1b adicionado (commit 7e4d26d), painel.spec.ts 18/18.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: b14a55c

Achado da rodada 1 (C1b sem teste) resolvido. Sem achados novos.
