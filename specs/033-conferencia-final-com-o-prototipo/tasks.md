# Tasks: 033 - Conferência final com o protótipo

Feitas na `feat/033-conferencia-final-com-o-prototipo`, criada a partir da `spec/033-conferencia-final-com-o-prototipo` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e a lista e o desenho no [Solutions](solutions.md).

- [ ] T001 [US1, US4] **Teste de conferência**: `conferencia.spec.ts` com dados de exemplo semeados só no teste e as linhas de Navegação, Novo e Painel, no computador e no celular; as diferenças aparecem como falhas
- [ ] T002 [US2, US3] **Navegação, Novo e Painel iguais**: corrigir cada diferença encontrada (ou listá-la para o PR com o motivo); as linhas dessas telas passam nos dois tamanhos
- [ ] T003 [US2, US3] **Agenda e Tarefas iguais**: linhas adicionadas ao teste, diferenças corrigidas ou listadas; passam nos dois tamanhos
- [ ] T004 [US2, US3] **Cotações, Projetos e Financeiro iguais**: linhas adicionadas ao teste, diferenças corrigidas ou listadas; passam nos dois tamanhos
- [ ] T005 [US2, US3] **Instagram igual e fecho**: linhas do Instagram no teste, diferenças corrigidas ou listadas; todas as linhas da lista do Solutions têm resultado (C1, C2)
- [ ] T006 [US2, US3] **CI verde e validação ponta a ponta**: `npx tsc -b`, `npm run test` e `./mvnw verify` verdes; `docker compose up --build` percorrido no computador e no celular; prints comparados com o protótipo; PR para a `develop` com a lista de correções e de diferenças (tela, protótipo, sistema, motivo) e o check "CI results" verde

## Ordem

T001 a T006, em sequência.
