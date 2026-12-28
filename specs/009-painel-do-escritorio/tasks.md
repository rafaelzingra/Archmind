# Tasks: 009 - Painel do escritório

Feitas na `feat/009-painel-do-escritorio`, criada a partir da `spec/009-painel-do-escritorio` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [x] T001 [US5] **Rota, menu e tela inicial**: antes de começar, mescla a `develop`; `/painel` em `areas.ts` (primeiro item, todos os papéis) e em `App.tsx` (fora do laço "Em breve"), com tela mínima; login, `/` e rota desconhecida levam a `/painel`; teste Playwright de C5 (menu e redirecionamento) passa em `npm run test`
- [x] T002 [US1, US2, US3] **Painel do titular**: `paginas/dadosPainel.ts` (itens, ordem, deduplicação, corte em 8, indicadores, reaproveitando as funções de `dinheiro.ts`, `dadosTarefas.ts` e `pedidos.ts`) e `Painel.tsx` com "Precisa de você", "Hoje", quatro indicadores e "Projetos em andamento", cada item com seu link; testes Playwright de C1, C2 e C3 (inclui saldo 20.330) passam
- [x] T003 [US4] **Painel da equipe e falhas por bloco**: equipe sem itens de cotação nem de caixa e sem chamar `/api/cotacoes`, `/api/avisos` e `/api/contas`; erro e "Tentar de novo" por bloco; recarga ao voltar para a aba; testes de C4 e das bordas passam; prints do computador e do celular em `screenshots/`, feitos fora da suíte por script temporário apagado depois e comparados com o protótipo
- [ ] T004 [US1 a US5] **CI verde e validação ponta a ponta**: `./mvnw verify` e `npm run test` verdes; `docker compose up --build` mostra o painel do titular e o da equipe; PR para a `develop` com o check "CI results" verde

## Ordem

T001, T002 e T003 em sequência (cada uma estende a tela da anterior); T004 por último.
