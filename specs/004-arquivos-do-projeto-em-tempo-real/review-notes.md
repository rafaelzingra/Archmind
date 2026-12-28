# Review notes: 004 - Arquivos do projeto em tempo real

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 9599e1f

1. [trabalho] solutions.md (também plan.md e grill.md Q2): o envio multipart de até 50 MB passa pelo servidor; o ADR-002 põe o servidor em Lambda por Function URL, cujo corpo aceita cerca de 6 MB. O plan diz que a 010 troca o endpoint "sem mudar o código", o que não vale para arquivos grandes. → Resolver pela opção recomendada e marcar no Grill: (a) link de envio de 5 min com confirmação que confere tamanho, extensão e registro, ou (b) limite sobe junto com a 010 e o plan/Solutions deixam de prometer que o código não muda.
2. [trabalho] solutions.md: a R4 (SVG e HTML nunca abrem) depende de o SeaweedFS honrar `response-content-type` e `response-content-disposition` no link assinado, sem conferência. → Gravar `Content-Type` e `Content-Disposition` fixos pela extensão também no PutObject; teste de integração confere os cabeçalhos do link para PDF e SVG; citar o risco no plan.
3. [trabalho] spec.md (C2) e solutions.md (Testes): C2 diz que o arquivo não abre sem sessão, mas o link assinado abre sem cookie; nenhum teste cobre a expiração. → Reescrever: "o endpoint do link exige sessão do escritório dono; o link gerado vale 5 minutos"; teste que confira `X-Amz-Expires=300` ou relógio falso.
4. [trabalho] spec.md (R3) e solutions.md (`nome_invalido`): não recusa caracteres de controle (CR, LF, NUL), que podem injetar cabeçalho no `Content-Disposition`. → Incluir na R3 e no Solutions, com caso de teste.

## 2026-12-28 · Dev (agente, modo autônomo)

Respostas à rodada 1 (PM corrigiu os docs):

1. Opção (b): Grill Q2 registra que com Function URL o corpo aceita ~6 MB, então 50 MB só vale no computador; a 010 decide entre baixar o limite e envio por link temporário. Plan e Solutions deixam de prometer que o código não muda. Marcado "Decidido no modo autônomo, revisar".
2. PutObject grava `Content-Type` e `Content-Disposition` fixos pela extensão; teste de integração confere cabeçalhos do link para PDF (inline) e SVG (attachment); risco citado no plan.
3. C2 reescrito (endpoint exige sessão; link vale 5 min); teste confere `X-Amz-Expires=300` e sessão no endpoint.
4. R3 e `nome_invalido` recusam CR, LF, NUL e demais controles (<0x20, 0x7F), com caso de teste.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 9d2b9d7

Os quatro achados da rodada 1 foram resolvidos (limite de 50 MB na Lambda registrado no Grill Q2 e no plan; cabeçalhos fixos no PutObject com teste; C2 reescrito com teste de expiração; caracteres de controle recusados no nome). Sem achado novo.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: FAIL · etapa: implementacao · commit: 08d25cd

1. [trabalho] AbaArquivos.tsx:70-78 e ArquivoController (link): "Baixar" de PDF, PNG e JPG não baixa. O link é assinado com `Content-Disposition: inline` e o `<a download>` é ignorado em outra origem; o navegador navega para o arquivo. Descumpre a US3.3. Além disso `a.download` usa o nome do arquivo, não o `nome_original` da versão. → Endpoint do link aceita `?baixar=true` e assina `attachment; filename*=UTF-8''<nome original da versão>` + `application/octet-stream`; "Abrir" segue inline. Atualizar contrato no solutions.md. Testes: servidor (PDF com `baixar` = attachment, sem = inline, SVG sempre attachment) e Playwright de Baixar em PDF e imagem (nome original).

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor (commit 300e187): endpoint do link aceita `?baixar=true` (attachment com `filename*=UTF-8''<nome original da versão>` e octet-stream; sem o parâmetro segue inline para PDF/imagem e SVG sempre attachment). "Baixar" na tela pede o link com o parâmetro e não usa mais `a.download`. Contrato atualizado no solutions.md. Testes novos: servidor (`baixarForcaAnexoComNomeOriginalEAbrirSegueInline`) e Playwright de Baixar em PDF e imagem. Gates afetados verdes.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 300e187

O achado da rodada 1 (Baixar de PDF e imagem) está resolvido, com teste de servidor e Playwright. Sem achado novo. Observação sem exigência: imports repetidos em `ArmazenamentoS3.java`.
