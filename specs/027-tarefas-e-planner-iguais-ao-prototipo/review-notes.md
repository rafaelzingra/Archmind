# Review notes: 027 - Tarefas e planner iguais ao protótipo

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 6e06645

1. spec.md (US3.4, C5) e solutions.md: o foco devolvido não é viável nos casos principais (Janela.tsx só devolve o foco se `origem.isConnected`; ao salvar com outro dia ou excluir, o botão some) → definir no Solutions o destino do foco quando o botão original sumiu e escrever o critério em C5 e na T005.
2. spec.md (US2.4, R3) e solutions.md (PlannerSemana): "cartão por outro caminho mostra o dia atual como primeira opção" não é testável; o caminho não existe → remover a frase e a opção extra do PlannerSemana.
3. solutions.md (JanelaTarefa) e spec.md (US3): o select só oferece dias da semana da própria tarefa; atrasada de semana passada não pode ser reagendada para hoje ou esta semana → incluir hoje e os dias úteis da semana corrente; cobrir em C4 ou C5.
4. solutions.md (dadosTarefas.ts) e tasks.md: não diz que `atrasada(t, hoje)` e o tipo `Tarefa` ficam inalterados (usados por dadosPainel.ts, Painel.tsx, VisaoGeralProjeto.tsx, pendencias.tsx) → declarar e pôr `npm run test` e `tsc` desses consumidores como critério da T002.
5. tasks.md (T003, T004, T005): C6 (400, 404, 500) só na T005; US1.6 e "Tarefa não encontrada" ao concluir/mover sem task → incluir esses testes nos critérios da T003 e T004; deixar na T005 só os da janela.
