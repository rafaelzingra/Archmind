# Tasks: 028 - Orçamento com valores e Cotações do protótipo

Feitas na `feat/028-orcamento-com-valores-e-cotacoes-do-prototipo`, criada a partir da `spec/028-orcamento-com-valores-e-cotacoes-do-prototipo` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [x] T001 [US1, US2] **Valores e envio no servidor**: migration das quatro colunas e `PUT /api/cotacoes/{id}/valores`; `valores` e `totalCentavos` nas respostas; `enviado` exige total maior que zero; `CotacoesTest` cobre feliz, negativo, acima do limite, 409, 404 para outro escritório, 403 para a equipe e envio com total zero (rotas `valores` e `enviado`); `./mvnw verify` passa
- [x] T002 [US2, US3] **Aceite sem dados e editar pedido no servidor**: migration de `projeto` sem `not null` em `prazo` e `area_m2` e `ProjetoServico.criar` com modo opcional só no aceite, com `ProjetoController.projetoJson` aceitando nulo; `aceitar` com `@RequestBody(required = false)` e sem `consumes`; `PUT /api/cotacoes/{id}`; `CotacoesTest` cobre aceite por POST sem corpo e sem Content-Type e com campos, editar (feliz, validações, 409 aceito), 404 para outro escritório e 403 para a equipe em `PUT` do pedido e `aceitar`; `./mvnw verify` passa
- [ ] T003 [US3] **Projeto com prazo e área opcionais**: (a migration e o modo opcional do `ProjetoServico` já vieram na T002) `PUT /api/projetos/{id}` com `prazo` e `areaM2`; `ProjetoController` (listas), `AgendaController`, `EstudioController` e `PonteController` tratam nulo (K1); testes passam: projeto sem prazo na lista, na edição e fora da agenda
- [ ] T004 [US3] **Projeto sem prazo no frontend**: tipos, `Projeto.tsx`, `Projetos.tsx`, `Painel.tsx`, `dadosPainel.ts` e `etapas.ts` com "Sem prazo definido" e "Área a definir" (a agenda não lista o projeto); "Editar dados" com prazo e área; `npx tsc -b` e `npm run test` verdes; testes de C3 na parte do projeto passam
- [ ] T005 [US1, US2] **Regras puras**: `pedidos.ts` com `reais`, `centavos`, `proximoDiaUtil` e frases do grupo; testes de unidade passam, incluindo arredondamento (K4)
- [ ] T006 [US1, US2, US4] **Tela de Cotações**: `Cotacoes.tsx` e estilos como `cotacoes.png`, com prazo sugerido, quatro valores e total ao vivo, enviar, "Cliente aceitou", "Lembrar de retomar contato", "Ver projetos" e recusar; atualizar `cotacoes.spec.ts` ao que mudou (K2); testes de C1, C2, C3, C4, C6 e C7 passam
- [ ] T007 [US3] **Editar pedido**: `JanelaPedido.tsx` com "Salvo", "A definir" e erros 400, 404 e 409; teste de C5 passa
- [ ] T008 [US5] **Celular**: grupos e detalhe em coluna única; teste de C6 no celular passa
- [ ] T009 [US1 a US5] **CI verde e validação ponta a ponta**: `npx tsc -b`, `npm run test` e `./mvnw verify` verdes; `docker compose up --build` conferido no computador e no celular; prints comparados com o protótipo; PR para a `develop` com o check "CI results" verde

## Ordem

T001 a T009, em sequência.
