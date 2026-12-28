# Plan: 029 - Financeiro igual ao protótipo

## Ordem

1. Servidor: coluna e API ([Solutions](solutions.md)), com testes. A tela depende de `nome` e `contraparte`.
2. Formulário "Novo" da conta com o campo novo.
3. Tela do Financeiro como no protótipo, depois o celular.
4. Validação ponta a ponta e PR.

## Integração

- O tipo `Conta` é compartilhado com `FinanceiroProjeto.tsx` e `dadosPainel.ts`; o campo novo é aditivo, e os dois seguem funcionando.
- Os avisos e o painel já abrem `/financeiro?mes=&aba=`, então o resumo de vencidas pode sair sem perder acesso.

## Riscos

Os do [Grill](grill.md) (K1 a K3). Migration: conferir o número livre depois de trazer a `develop`.

## Validação

`npx tsc -b`, `npm run test` e `./mvnw verify` verdes; `docker compose up --build` conferido no computador e no celular, com prints comparados com `financeiro.png`.
