# Solutions: 029 - Financeiro igual ao protótipo

## Decisão

Uma coluna nova, um campo aditivo na API de contas e reescrita da tela e do formulário de conta. Enquadra-se em `docs/arquitetura.md`; não precisa de ADR. Alternativa descartada: reaproveitar `descricao` (Grill, Q1).

## Contrato de API

Só o titular, filtrado por escritório, como hoje.

- `POST /api/contas` (muda): aceita `contraparte` (texto opcional, até 120 caracteres após `trim`; vazio ou ausente vale nulo). Acima disso: 400 com `campos.contraparte` = "Informe até 120 caracteres". As contas de uma série herdam o mesmo valor. O restante do contrato não muda.
- Conta, em `GET /api/contas`, `POST` e `PATCH`: ganha `contraparte` (texto ou `null`) e `nome` (resolvido: `contraparte`, senão o cliente do projeto, senão `descricao`). Os demais campos ficam como estão.
- `PATCH /api/contas/{id}` e `DELETE /api/contas/{id}`: sem mudança (baixar, desfazer e excluir já existem).

## Dados

Migration no próximo número livre depois de trazer a `develop` (hoje seria V14; conferir as `feat/*` abertas): `conta.contraparte text` nula, com `check (char_length(contraparte) <= 120)`. Sem backfill.

## Segurança

Sem rota nova. Consultas continuam filtradas por `escritorio_id`. O texto é renderizado como texto.

## Componentes

- **`dinheiro.ts`:** tipo `Conta` com `contraparte` e `nome`; remover `resumo` se ficar sem uso (K3).
- **`Financeiro.tsx`:** título do mês com setas discretas ("Mês anterior", "Próximo mês") e "Hoje" fora do mês atual; sem o resumo de vencidas; `Linha` com `c.nome`, detalhe (projeto e parcela; sem projeto, descrição), ação "Registrar recebimento", "Marcar como paga" ou "Desfazer baixa" e "Excluir" discreto.
- **`Novo.tsx` e `dadosNovo.ts`:** campo "De quem" ou "Para quem" conforme o tipo (obrigatório, até 120) em `contraparte`, e "Do que se trata" em `descricao`, trocando o campo único de hoje; o corpo enviado ganha `contraparte`.
- **`estilo.css`:** título com setas, linha como o protótipo e coluna única no celular.

## Backend

`ContasController`: `SELECT` e `mapear` com `contraparte` e `nome`; `criar` valida e grava.

## Testes

- **Backend:** `ContasTest` cobre `contraparte` na criação (feliz, vazio, 121 caracteres, série herdando), `nome` pelas três origens e 404 para outro escritório.
- **Tela (Playwright, `page.route`, relógio fixo):** C1 a C6, no computador e no celular; atualizar `financeiro.spec.ts` e `novo.spec.ts` (K1). Prints em `screenshots/` por script temporário apagado depois, comparados manualmente com `financeiro.png` (C6 é coberto por asserções).
