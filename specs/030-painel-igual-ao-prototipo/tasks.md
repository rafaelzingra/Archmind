# Tasks: 030 - Painel igual ao protótipo

Feitas na `feat/030-painel-igual-ao-prototipo`, criada a partir da `spec/030-painel-igual-ao-prototipo` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [ ] T001 [US1] **Mesma lista no painel e no sino**: hook `useListaPrecisaDeVoce`, sino com "Agente terminou", conta em atraso pelo `nome`; testes de C1 e C2 passam (K1, K3), incluindo o número do sino igual ao total
- [ ] T002 [US2, US3] **"Hoje" e indicadores**: local no "Hoje" e os textos dos quatro indicadores ("A receber em janeiro", "Nada em atraso", "Contando os R$ X em atraso", "Se tudo for pago em dia"); testes de C3 e C4 passam, com e sem atraso
- [ ] T003 [US4] **Projetos em linhas**: `LinhaProjeto` com etapa, faixa de cinco passos e próximo marco, abrindo o projeto; teste de C5 passa
- [ ] T004 [US5] **Largura e celular**: estilos do painel como `painel.png` e `celular-painel.png`; asserções de C6 passam (largura igual à de Projetos, blocos lado a lado, quatro indicadores; celular em coluna única, sem rolagem horizontal, ação visível e clicável)
- [ ] T005 [US1 a US5] **CI verde e validação ponta a ponta**: `npx tsc -b`, `npm run test` e `./mvnw verify` verdes; `docker compose up --build` conferido no computador e no celular; prints comparados manualmente com `painel.png` e `celular-painel.png`; PR para a `develop` com o check "CI results" verde

## Ordem

T001 a T005, em sequência.
