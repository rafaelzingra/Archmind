# Plan: 030 - Painel igual ao protótipo

## Ordem

1. Lista única de pendências para o painel e o sino ([Solutions](solutions.md), `pendencias.tsx`). Os blocos novos dependem dela.
2. "Hoje" com local e os quatro indicadores com os textos novos.
3. "Projetos em andamento" em linhas, depois largura e celular.
4. Validação ponta a ponta e PR.

## Integração

- `Casca` já tem os trabalhos do Estúdio; o painel os lê pelo contexto da rota e o sino por prop. Nenhuma chamada nova.
- O menu continua lendo `contadorCotacoes` do provedor, que não muda (K3).
- A 033 conferirá o painel de novo; nada aqui depende dela.

## Riscos

Os do [Grill](grill.md) (K1 a K3). Prints do celular só da janela visível, sem `fullPage` (`docs/arquitetura.md`).

## Validação

`npx tsc -b`, `npm run test` e `./mvnw verify` verdes; `docker compose up --build` conferido no computador e no celular, com prints comparados com `painel.png` e `celular-painel.png`.
