# Tasks: 029 - Financeiro igual ao protótipo

Feitas na `feat/029-financeiro-igual-ao-prototipo`, criada a partir da `spec/029-financeiro-igual-ao-prototipo` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [ ] T001 [US1] **Quem ou para quem no servidor**: migration de `conta.contraparte`; `POST /api/contas` aceita e valida; `contraparte` e `nome` nas respostas; `ContasTest` cobre feliz, vazio, 121 caracteres, série herdando, `nome` pelas três origens e 404 para outro escritório; `./mvnw verify` passa
- [ ] T002 [US1] **Formulário de conta**: "De quem" ou "Para quem" e "Do que se trata" no "Novo"; teste de C1 passa e `novo.spec.ts` atualizado (K1) com os testes de C5 do formulário: vazio bloqueia, mais de 120 caracteres mostra erro, corpo leva `contraparte`
- [ ] T003 [US2, US3] **Tela do Financeiro**: `Financeiro.tsx` e estilos como `financeiro.png`, com mês no título e troca discreta, sem resumo de vencidas, linha com nome, vencimento, situação, valor e ação, desfazer baixa e "Excluir" discreto; `financeiro.spec.ts` atualizado (K1); testes de C2 a C4 e o 404 de C5 passam
- [ ] T004 [US4] **Celular**: coluna única; asserções de C6 passam (celular: totais e linha em coluna única, sem rolagem horizontal, botão da ação visível e clicável; computador: título do mês, cinco totais e seletor na ordem do protótipo)
- [ ] T005 [US1 a US4] **CI verde e validação ponta a ponta**: `npx tsc -b`, `npm run test` e `./mvnw verify` verdes; `docker compose up --build` conferido no computador e no celular; prints comparados manualmente com `financeiro.png`; PR para a `develop` com o check "CI results" verde

## Ordem

T001 a T005, em sequência.
