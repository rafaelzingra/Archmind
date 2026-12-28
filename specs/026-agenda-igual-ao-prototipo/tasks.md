# Tasks: 026 - Agenda igual ao protótipo

Feitas na `feat/026-agenda-igual-ao-prototipo`, criada a partir da `spec/026-agenda-igual-ao-prototipo` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [x] T001 [US1] **Regras da semana**: `semana.ts` com dias visíveis, título, horas, texto de prazo e rótulo "Obra" (R1) aplicado onde o tipo aparece; testes de unidade de C1, C2, C3 e C4 (rótulo) passam
- [ ] T002 [US1] **Semana no computador**: `Agenda.tsx` e estilos com colunas dos dias visíveis, hoje destacado, prazos e orçamentos no topo, bloco com horário e tipo, troca de semana discreta; atualizar `agenda.spec.ts` e `novo.spec.ts` ao que mudou (K1); testes de C1 a C4 na tela passam
- [ ] T003 [US2, US3] **Janela do compromisso e mudar de dia**: `JanelaCompromisso.tsx`, aviso pelo `Recado` (`dizer`), "Mudar para outro dia", "Abrir <projeto>", "Editar compromisso", e arrastar com destaque e mensagem; erro 404 e 500 ao mover; testes de C5, C6 e C8 passam
- [ ] T003b [US1] **Texto da validação**: `AgendaController` devolve "Escolha Reunião ou Obra" e `AgendaTest` confere a mensagem; `./mvnw verify` passa
- [ ] T004 [US4] **Celular**: lista por dia com "Dia livre", janela ao tocar, sem arrastar; teste de C7 passa
- [ ] T005 [US1 a US4] **CI verde e validação ponta a ponta**: `npx tsc -b`, `npm run test` e `./mvnw verify` verdes; `docker compose up --build` conferido no computador e no celular; prints comparados com o protótipo; PR para a `develop` com o check "CI results" verde

## Ordem

T001, T002, T003, T003b, T004 e T005, em sequência.
