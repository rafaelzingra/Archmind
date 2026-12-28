# Solutions: 031 - Nota fiscal registrada à mão

## Decisão

Uma tabela, quatro rotas, um campo aditivo na conta e janelas novas no Financeiro. Enquadra-se em `docs/arquitetura.md`; não precisa de ADR. Alternativa descartada: guardar o PDF como arquivo do projeto (Grill, Q2).

## Contrato de API

Só o titular, filtrado por escritório. `/api/contas/**` já está restrito ao titular na `SegurancaConfig`.

- Conta, em `GET /api/contas`, `POST` e `PATCH`: ganha `nota` (`null` ou `{ numero, registradaEm, temPdf }`).
- `POST /api/contas/{id}/nota` (multipart: `numero` texto, `pdf` arquivo opcional): 201 com o objeto `nota`. 400 com `campos.numero` = "Informe o número da nota (até 30 caracteres)" ou `campos.pdf` = "Envie um arquivo PDF" ou "O PDF passa do limite". 404 se a conta não é do escritório. 409 `nota_nao_permitida` (não é a receber, não está baixada, ou já tem nota).
- `DELETE /api/contas/{id}/nota`: 204; apaga o registro e o PDF do armazenamento (`apagar(chave)`). 404 sem conta ou sem nota.
- `GET /api/contas/{id}/nota/pdf/link`: `{ url }` com validade de 5 minutos, `inline`. 404 sem conta, sem nota ou sem PDF.
- `PATCH /api/contas/{id}` com `baixada=false` e `DELETE /api/contas/{id}`: respondem 409 `conta_com_nota` quando há nota (R4).

## Dados

Migration no próximo número livre depois de trazer a `develop` (hoje seria V16; conferir as `feat/*` abertas): `nota_fiscal (id uuid pk, escritorio_id uuid not null references escritorio (id), conta_id uuid not null unique references conta(id), numero text not null check (char_length(numero) between 1 and 30), pdf_chave text, registrada_em timestamptz not null)`. Sem backfill.

## Segurança

Toda consulta filtra por `escritorio_id` da sessão. A chave do PDF é `<escritório>/notas/<conta>/<uuid>`, sem nome enviado pela tela. Tipo conferido pela extensão e pelos bytes iniciais `%PDF`; `contentType` fixo `application/pdf`. Número renderizado como texto.

## Componentes

- **Backend:** `NotaFiscalController` (rotas acima) usando `Armazenamento` e `TiposDeArquivo` da 004; `ContasController` ganha o `left join` da nota em `SELECT`/`mapear` e a recusa 409 em `alterar` e `excluir`. `Armazenamento`, `ArmazenamentoS3` e `ArmazenamentoFalso` ganham `apagar(chave)`. No registro, a transação trava a conta (`select ... for update`, filtrado pelo escritório da sessão), confere "a receber, baixada, sem nota" e insere com o `escritorio_id` da conta já conferida; se o insert falhar, o PDF já enviado é apagado. `alterar` (`baixada=false`) e `excluir` travam a mesma linha e conferem a nota antes de mudar, então nota em conta não baixada nunca ocorre.
- **`dinheiro.ts`:** tipo `Conta` com `nota`.
- **`Financeiro.tsx`:** na linha, "Emitir nota fiscal" (R1) ou "Nota emitida" (botão); some "Desfazer baixa" e "Excluir" com nota.
- **`JanelaNota.tsx` e `dadosNota.ts`:** janela de emitir (dados com "Copiar", aviso, número, PDF) e janela de ver (dados, "Abrir PDF", "Desfazer registro" com confirmação); texto do serviço e validação do número em `dadosNota.ts`.
- **`estilo.css`:** janelas e botões no celular.

## Testes

- **Backend:** `NotaFiscalTest` cobre registro com e sem PDF, número vazio e de 31 caracteres, arquivo não PDF e grande, conta a pagar, não baixada e com nota (409), desfazer, link do PDF, `apagar` do PDF no desfazer e na falha do insert, registrar x `baixada=false` concorrentes (nunca nota em conta não baixada), recusa de `baixada=false` e `DELETE` da conta com nota, 404 para outro escritório e 403 para a equipe.
- **Tela (Playwright, `page.route`):** C1 a C6, no computador e no celular; atualizar `financeiro.spec.ts` (K2). Prints em `screenshots/` por script temporário apagado depois, comparados com o protótipo.
