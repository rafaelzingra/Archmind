# Tasks: 027 - Tarefas e planner iguais ao protótipo

Feitas na `feat/027-tarefas-e-planner-iguais-ao-prototipo`, criada a partir da `spec/027-tarefas-e-planner-iguais-ao-prototipo` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [x] T001 [US3] **Editar título no servidor**: `TarefaController` aceita `titulo` no PATCH; `TarefasTest` cobre feliz, vazio, maior que 200, 404 e corpo vazio; `./mvnw verify` passa
- [x] T002 [US1, US2] **Regras da lista e do planner**: `dadosTarefas.ts` com grupos, atrasada em "Hoje", `diaDestaque` e `diasUteis`; testes de unidade de C1 e C2 passam; `atrasada` e `Tarefa` inalterados, com `tsc -b` e `npm run test` verdes nos consumidores (`dadosPainel.ts`, `Painel.tsx`, `VisaoGeralProjeto.tsx`, `pendencias.tsx`)
- [ ] T003 [US1] **Lista**: `Tarefas.tsx` e estilos com título, campo, grupos, linha sem "Excluir" e sem "Atrasada", dia em destaque; atualizar `tarefas.spec.ts` ao que mudou (K1); testes de C1 a C3 na tela passam, mais título vazio (400) ao adicionar, "Tarefa não encontrada" (404) e erro geral (500) ao concluir
- [ ] T004 [US2] **Planner**: `PlannerSemana.tsx` com cinco dias úteis e "Sem dia" numa linha, cartão e escolha do dia como no protótipo, troca de semana discreta; testes de C3 e C4 passam, mais 404 e 500 ao escolher o dia
- [ ] T005 [US3] **Janela da tarefa**: `JanelaTarefa.tsx` com editar título e dia (R5), excluir com confirmação, "Salvo", erros 400, 404 e 500 da janela e foco (R6) ao fechar, inclusive quando o botão sumiu; testes de C5 e dos erros da janela passam
- [ ] T006 [US4] **Celular**: lista e planner em coluna única com a janela ao tocar; teste de C7 passa
- [ ] T007 [US1 a US4] **CI verde e validação ponta a ponta**: `npx tsc -b`, `npm run test` e `./mvnw verify` verdes; `docker compose up --build` conferido no computador e no celular; prints comparados com o protótipo; PR para a `develop` com o check "CI results" verde

## Ordem

T001, T002, T003, T004, T005, T006 e T007, em sequência.
