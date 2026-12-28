# Tasks: 008 - Contas a pagar e a receber

Feitas na `feat/008-contas-a-pagar-e-a-receber`, criada a partir da `spec/008-contas-a-pagar-e-a-receber` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [x] T001 [US1, US2, US3, US5] **Contas no servidor**: antes de começar, mescla a `develop` e confere a numeração das migrations (próximo número livre) e a linha de `SegurancaConfig` (conflito esperado com a 007); `V<n>__contas.sql`, `GET/POST/PATCH/DELETE /api/contas` (inclui parcelas e mensal) e regra de titular em `SegurancaConfig`, tudo filtrado pelo escritório da sessão; testes de C1 e C3 passam em `./mvnw verify`, junto com a suíte anterior
- [x] T002 [US3, US4, US5] **Tela Financeiro**: troca o "Em breve" de `/financeiro` pela tela com mês, cinco totais, abas "A receber" e "A pagar", resumo de vencidas e próximos 7 dias, estado vazio, baixa, desfazer e excluir; testes Playwright (inclui C2 e equipe sem acesso) passam em `npm run test`
- [x] T003 [US1, US2] **Formulário "Novo"**: conta única, parcelada e mensal, projeto opcional, valor em reais convertido para centavos e erros de campo; testes Playwright passam; prints da tela, no computador e no celular, em `screenshots/`, feitos fora da suíte por script temporário apagado depois e comparados com o protótipo
- [ ] T004 [US1 a US5] **CI verde e validação ponta a ponta**: `docker compose up --build` permite criar contas, dar baixa e ver os totais como titular, e a equipe não acessa; PR para a `develop` com o check "CI results" verde (local: suíte completa verde; falta `docker compose up --build` e o CI do PR)

## Ordem

T001, depois T002 e T003 em sequência (o formulário usa a lista e o estado da tela); T004 por último.
