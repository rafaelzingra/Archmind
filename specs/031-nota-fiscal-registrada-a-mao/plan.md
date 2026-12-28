# Plan: 031 - Nota fiscal registrada à mão

## Ordem

1. Servidor primeiro: migration, rotas da nota e a recusa 409 em baixa e exclusão. Detalhes no [Solutions](solutions.md).
2. Regras puras (`dadosNota.ts`), depois a linha do Financeiro e as janelas.
3. Celular e validação ponta a ponta.

## Integração

- A janela de ver a nota só pede o link do PDF no clique em "Abrir PDF", nunca ao listar contas.
- Depois de registrar ou desfazer, a tela recarrega `GET /api/contas` (fonte única do estado, como no resto do Financeiro).
- O envio é `multipart`; o cliente HTTP da tela não pode fixar `Content-Type` JSON nessa chamada.

## Riscos

Os do [Grill](grill.md) (K1 a K4); a trava da linha da conta evita nota em conta não baixada. Além deles, a migration precisa de `left join` único por conta, para a lista não duplicar linhas.

## Validação

`npx tsc -b`, `npm run test`, `./mvnw verify`, `docker compose up --build` conferido no computador e no celular: registrar com PDF, abrir o PDF, tentar desfazer a baixa (ausente), desfazer o registro. Prints comparados com o protótipo.
