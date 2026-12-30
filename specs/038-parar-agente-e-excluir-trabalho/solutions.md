# Solutions: 038 - Parar agente e excluir trabalho

## Decisão

Um estado novo, `PARADO`, e dois comandos no servidor: parar e excluir. O servidor é quem decide; o `ligar.mjs` descobre pelo sinal que já manda (`/passo`), que passa a responder 409 a quem não tem mais a vez, e encerra os processos do trabalho. As regras estão na [spec](spec.md).

## Contrato de API

**`POST /api/estudio/trabalhos/{id}/parar`** (sessão): trabalho `ANDANDO` ou `DEVOLVIDO`. Vira `PARADO` com `passo`, `vez`, `visto_em` e `erro` nulos; `rodada`, `comentario`, `resultado`, `decisoes` e `escolha` ficam como estavam. Apaga o PDF pendente (`caderno_pendente_chave`, ver Dados); o caderno da rodada anterior (`caderno_chave`) não é tocado. Responde 200 com o trabalho completo. Outro estado: 409 `estado_mudou`.

**`POST /api/estudio/trabalhos/{id}/tentar`** (existente): passa a aceitar `FALHOU` ou `PARADO`, com a mesma regra de volta (`DEVOLVIDO` se `rodada > 1`, senão `ANDANDO`). Para o pedido de Instagram continua 409 `use_instagram`.

**`DELETE /api/estudio/trabalhos/{id}`** (sessão): estados `PRONTO`, `APROVADO`, `FALHOU` e `PARADO`. Com `?parar=1` aceita também `ANDANDO` e `DEVOLVIDO` (os dois em uma transação). Sem `parar=1`, trabalho andando dá 409 `em_andamento`. Na transação: trava a linha, tira `arquivo_versao.trabalho_id` das versões dele (o PDF fica em Arquivos como arquivo comum), apaga a linha. Depois do commit, apaga do armazenamento o `caderno_chave` e o `caderno_pendente_chave` (falha ao apagar só vai ao log). Responde 204; outro escritório ou id inexistente: 404 `trabalho_nao_encontrado`; já excluído por outro clique: 404.

**Regras comuns:** projeto arquivado recusa (`exigirAtivo`, como `tentar`). Para o agente `instagram`, `parar` e `excluir` conferem o papel `TITULAR` antes de qualquer outra coisa (inclusive do estado) e devolvem 403 `sem_permissao`, sem conteúdo do trabalho na resposta; trabalho de outro escritório é 404 `trabalho_nao_encontrado`. O `use_instagram` do `exigir` deixa de valer para `parar` e `excluir`.

**Caderno na ponte (muda):** `POST .../caderno` grava o PDF em `caderno_pendente_chave` (apagando o pendente anterior), com o `UPDATE` condicionado a `id`, `vez` e `estado in ('ANDANDO','DEVOLVIDO')`; se alterar 0 linhas, apaga o arquivo recém-gravado e responde 409 `trabalho_de_outro`. `POST .../resultado` com `caderno` exige o pendente e o promove a `caderno_chave`, apagando o antigo; sem `caderno`, apaga o antigo e o pendente. Assim a rodada anterior mantém o PDF dela até a nova ser entregue, e PDF que chega depois de parar ou excluir nunca fica órfão.

**Ponte, sem rota nova:** `passo`, `resultado` e `falha` já exigem `estado in ('ANDANDO','DEVOLVIDO')` e a `vez`, então um trabalho parado ou excluído responde 409 `trabalho_de_outro` a todos. `proximo` não assume `PARADO`. `entregas` enviadas aos outros agentes deixam de ter o trabalho excluído (a linha não existe) e trazem o `PARADO` com resultado de rodada anterior como "ainda não conferida por ela" (`SITUACAO` de `estudio/trabalho.mjs`).

**`GET /api/estudio` e `/trabalhos/{id}`:** `estado` pode ser `PARADO`. Nenhum campo novo.

## Dados

Migration com o próximo número livre depois de trazer a `develop` (hoje V24):

```sql
alter table trabalho_agente add column caderno_pendente_chave text, add column caderno_pendente_tamanho bigint;
alter table arquivo_versao add column entrega_agente text;
update arquivo_versao v set entrega_agente = t.agente from trabalho_agente t where t.id = v.trabalho_id;
alter table trabalho_agente drop constraint trabalho_agente_estado_check;
alter table trabalho_agente add constraint trabalho_agente_estado_check
    check (estado in ('ANDANDO', 'PRONTO', 'APROVADO', 'DEVOLVIDO', 'FALHOU', 'PARADO'));
```

(O nome real da constraint é conferido no banco antes de escrever.) O índice `trabalho_instagram_aberto` não muda: `PARADO` fica fora dele, e é o que permite pedir outro (Q5). A FK de `arquivo_versao.trabalho_id` não muda: o servidor a zera antes de apagar. `entrega_agente` é a marca que sobrevive: `GuardaArquivos.guardar`, chamado por `EntregaEmArquivo`, passa a gravá-la junto de `trabalho_id` em todo PDF novo de entrega (a migration só preenche os que já existem). Onde hoje se lê `v.trabalho_id is null` para dizer "arquivo do projeto" (envio ao agente em `PonteController`, `sugestoes` da Revisão em `EstudioController`), passa-se a ler `v.entrega_agente is null`; `ArquivoController` mostra o agente por `coalesce(t.agente, v.entrega_agente)`. Nada visível muda para o PDF de um trabalho excluído. Sugestões do Estúdio (`not exists trabalho_agente`) voltam sozinhas quando o trabalho é excluído.

## O `ligar.mjs`

- **Sinal:** `SINAL_MS` de 20 s para 3 s. Resposta 409 marca o trabalho como `perdido` e chama `encerrarTudo()`.
- **`estudio/processos.mjs` (novo):** `registrar(processo)`, `encerrarTudo()` e `encerrar(pid)` (mais `liberar()`, chamado no começo de cada trabalho: depois de `encerrarTudo()`, o que for registrado antes de `liberar()` já nasce encerrado, para um navegador que abre logo depois do 409 não escapar). No Windows `taskkill /pid /T /F`; fora dele os processos nascem com `detached: true` e saem com `process.kill(-pid, 'SIGKILL')`. `rodarAgente` (`ligar.mjs`), `fotos.mjs` e `caderno.mjs` registram o que abrem (Claude, navegador) e o servidor local de cada um se fecha quando o navegador morre. `encerrar` de `ligar.mjs` passa a usar este módulo.
- **Depois de perdido:** `trabalhar` não envia resultado, caderno nem falha; apaga a pasta do trabalho (com nova tentativa curta no Windows, onde o arquivo pode demorar a soltar) e volta ao laço de `proximo`. Resposta 409 em `resultado`, `caderno` ou `falha` também vale como `perdido`, em vez de "O sistema recusou a entrega".
- `versaoDoPrograma()` inclui `processos.mjs`.

## Tela

- **`dadosEstudio.ts`:** `EstadoTrabalho` ganha `PARADO` ("Parado"); `abrivel` aceita `PARADO`. **`dadosInstagram.ts`:** o estado da sugestão ganha `PARADO`.
- **`Estudio.tsx` (`AcaoDoTrabalho`) e `Trabalho.tsx`:** andando, "Parar" (e "Parar e excluir" discreto); parado, "Tentar de novo" e "Excluir"; demais, "Excluir". Texto do subtítulo de `PARADO`: "Você parou este trabalho."
- **Confirmação (`ConfirmarExclusao`, componente novo em `frontend/src/paginas/`):** janela com `role="dialog"`, foco no "Cancelar", Esc fecha. Aviso do PDF só quando o trabalho é aprovado e tem arquivo guardado (o campo `resultado` não basta; a tela usa a aba Arquivos que já carrega, ou, na lista, avisa sempre para `APROVADO`).
- **`PainelSugestoes.tsx`:** andando, "Parar"; `PARADO`, "Pedir de novo" e "Excluir"; `PRONTO`, "Excluir" ao lado do que já existe. Só o titular.
- Depois de excluir, volta à lista com o recado "Trabalho excluído".

## Testes

- **Integração (`EstudioTest`, `EntregaEmArquivoTest`):** parar de cada estado (409 nos que não valem); parar mantém resultado, rodada e comentário; `resultado`, `caderno`, `passo` e `falha` com a `vez` antiga dão 409 depois de parar e de excluir; `proximo` não assume `PARADO`; `tentar` de `PARADO` volta ao estado certo; excluir de cada estado (409 em andamento sem `parar=1`, 204 com); excluir de outro escritório dá 404; o PDF de teste nasce pelo fluxo normal (aprovar depois da migration, via `EntregaEmArquivo`), nunca por insert direto, e a versão guardada tem `entrega_agente`; PDF aprovado continua em Arquivos com o rótulo do agente, `completar()` não o recria, não vai ao agente em `recebido/` e `sugestoes` não passa a sugerir a Revisão por causa dele; parar a rodada 2 depois do PDF mantém o caderno da rodada 1; PDF enviado depois de parar e depois de excluir dá 409 e não deixa arquivo no armazenamento; caderno sai do armazenamento; trabalhos seguintes e tarefas ficam; projeto arquivado recusa; Instagram: equipe (não titular) recebe 403 `sem_permissao` em parar e excluir em qualquer estado, e outro escritório 404, sem conteúdo na resposta; novo pedido de Instagram depois de parar.
- **Unidade (`estudio/processos.test.mjs`, `ligar.test.mjs`):** com o servidor falso respondendo 409 ao sinal, o processo filho (um `node` que abre outro `node`) e o navegador falso com processo neto (este só fora do Windows, por ser um script com shebang) são encerrados em até 5 s, a pasta some e nada é enviado; o `ligar.mjs` segue para o próximo pedido. Caso da corrida: parar durante o envio, com 409 em `caderno` e em `resultado`, não vira falha, não chama `/falha` e apaga a pasta.
- **Tela (`frontend/tests/estudio.spec.ts`, `instagram-sugestao.spec.ts`, 1280 e 390 px):** parar, tentar de novo, excluir com confirmação e cancelamento, "Parar e excluir", aviso do PDF, painel do Instagram; prints em `screenshots/`.
- **Agente real:** `node estudio/ligar.mjs` com um trabalho de verdade, parado pela tela; lista de processos antes e depois (`Get-CimInstance Win32_Process` no Windows, `ps` fora dele) sem `claude` nem navegador do trabalho (C1).
