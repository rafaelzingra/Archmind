# Solutions: 038 - Parar agente e excluir trabalho

## Decisão

Um estado novo, `PARADO`, e dois comandos no servidor: parar e excluir. O servidor é quem decide; o `ligar.mjs` descobre pelo sinal que já manda (`/passo`), que passa a responder 409 a quem não tem mais a vez, e encerra os processos do trabalho. As regras estão na [spec](spec.md).

## Contrato de API

**`POST /api/estudio/trabalhos/{id}/parar`** (sessão): trabalho `ANDANDO` ou `DEVOLVIDO`. Vira `PARADO` com `passo`, `vez`, `visto_em` e `erro` nulos; `rodada`, `comentario`, `resultado`, `decisoes` e `escolha` ficam como estavam. Apaga o PDF do caderno enviado nesta rodada se o `resultado` guardado não tem `caderno`. Responde 200 com o trabalho completo. Outro estado: 409 `estado_mudou`.

**`POST /api/estudio/trabalhos/{id}/tentar`** (existente): passa a aceitar `FALHOU` ou `PARADO`, com a mesma regra de volta (`DEVOLVIDO` se `rodada > 1`, senão `ANDANDO`). Para o pedido de Instagram continua 409 `use_instagram`.

**`DELETE /api/estudio/trabalhos/{id}`** (sessão): estados `PRONTO`, `APROVADO`, `FALHOU` e `PARADO`. Com `?parar=1` aceita também `ANDANDO` e `DEVOLVIDO` (os dois em uma transação). Sem `parar=1`, trabalho andando dá 409 `em_andamento`. Na transação: trava a linha, tira `arquivo_versao.trabalho_id` das versões dele (o PDF fica em Arquivos como arquivo comum), apaga a linha. Depois do commit, apaga o `caderno_chave` do armazenamento (falha ao apagar só vai ao log). Responde 204; outro escritório ou id inexistente: 404 `trabalho_nao_encontrado`; já excluído por outro clique: 404.

**Regras comuns:** projeto arquivado recusa (`exigirAtivo`, como `tentar`). Trabalho sem projeto (Instagram) só é aceito para o titular, com o mesmo erro que as outras ações do titular já devolvem; o `use_instagram` do `exigir` deixa de valer para `parar` e `excluir`.

**Ponte, sem rota nova:** `passo`, `resultado`, `caderno` e `falha` já exigem `estado in ('ANDANDO','DEVOLVIDO')` e a `vez`, então um trabalho parado ou excluído responde 409 `trabalho_de_outro` a todos. `proximo` não assume `PARADO`. `entregas` enviadas aos outros agentes deixam de ter o trabalho excluído (a linha não existe) e trazem o `PARADO` com resultado de rodada anterior como "ainda não conferida por ela" (`SITUACAO` de `estudio/trabalho.mjs`).

**`GET /api/estudio` e `/trabalhos/{id}`:** `estado` pode ser `PARADO`. Nenhum campo novo.

## Dados

Migration com o próximo número livre depois de trazer a `develop` (hoje V24):

```sql
alter table trabalho_agente drop constraint trabalho_agente_estado_check;
alter table trabalho_agente add constraint trabalho_agente_estado_check
    check (estado in ('ANDANDO', 'PRONTO', 'APROVADO', 'DEVOLVIDO', 'FALHOU', 'PARADO'));
```

(O nome real da constraint é conferido no banco antes de escrever.) O índice `trabalho_instagram_aberto` não muda: `PARADO` fica fora dele, e é o que permite pedir outro (Q5). A FK de `arquivo_versao.trabalho_id` não muda: o servidor a zera antes de apagar. Sugestões do Estúdio (`not exists trabalho_agente`) voltam sozinhas quando o trabalho é excluído.

## O `ligar.mjs`

- **Sinal:** `SINAL_MS` de 20 s para 3 s. Resposta 409 marca o trabalho como `perdido` e chama `encerrarTudo()`.
- **`estudio/processos.mjs` (novo):** `registrar(processo)`, `encerrarTudo()` e `encerrar(pid)`. No Windows `taskkill /pid /T /F`; fora dele os processos nascem com `detached: true` e saem com `process.kill(-pid, 'SIGKILL')`. `rodarAgente` (`ligar.mjs`), `fotos.mjs` e `caderno.mjs` registram o que abrem (Claude, navegador) e o servidor local de cada um se fecha quando o navegador morre. `encerrar` de `ligar.mjs` passa a usar este módulo.
- **Depois de perdido:** `trabalhar` não envia resultado, caderno nem falha; apaga a pasta do trabalho (com nova tentativa curta no Windows, onde o arquivo pode demorar a soltar) e volta ao laço de `proximo`. Resposta 409 em `resultado`, `caderno` ou `falha` também vale como `perdido`, em vez de "O sistema recusou a entrega".
- `versaoDoPrograma()` inclui `processos.mjs`.

## Tela

- **`dadosEstudio.ts`:** `EstadoTrabalho` ganha `PARADO` ("Parado"); `abrivel` aceita `PARADO`. **`dadosInstagram.ts`:** o estado da sugestão ganha `PARADO`.
- **`Estudio.tsx` (`AcaoDoTrabalho`) e `Trabalho.tsx`:** andando, "Parar" (e "Parar e excluir" discreto); parado, "Tentar de novo" e "Excluir"; demais, "Excluir". Texto do subtítulo de `PARADO`: "Você parou este trabalho."
- **Confirmação (`ConfirmarExclusao`, componente novo em `frontend/src/paginas/`):** janela com `role="dialog"`, foco no "Cancelar", Esc fecha. Aviso do PDF só quando o trabalho é aprovado e tem arquivo guardado (o campo `resultado` não basta; a tela usa a aba Arquivos que já carrega, ou, na lista, avisa sempre para `APROVADO`).
- **`PainelSugestoes.tsx`:** andando, "Parar"; `PARADO`, "Pedir de novo" e "Excluir"; `PRONTO`, "Excluir" ao lado do que já existe. Só o titular.
- Depois de excluir, volta à lista com o recado "Trabalho excluído".

## Testes

- **Integração (`EstudioTest`, `EntregaEmArquivoTest`):** parar de cada estado (409 nos que não valem); parar mantém resultado, rodada e comentário; `resultado`, `caderno`, `passo` e `falha` com a `vez` antiga dão 409 depois de parar e de excluir; `proximo` não assume `PARADO`; `tentar` de `PARADO` volta ao estado certo; excluir de cada estado (409 em andamento sem `parar=1`, 204 com); excluir de outro escritório dá 404; PDF aprovado continua em Arquivos e `completar()` não o recria; caderno sai do armazenamento; trabalhos seguintes e tarefas ficam; projeto arquivado recusa; Instagram só titular; novo pedido de Instagram depois de parar.
- **Unidade (`estudio/processos.test.mjs`, `ligar.test.mjs`):** com o servidor falso respondendo 409 ao sinal, o processo filho (um `node` que abre outro `node`) e o navegador falso são encerrados em até 5 s, a pasta some e nada é enviado; o `ligar.mjs` segue para o próximo pedido.
- **Tela (`frontend/tests/estudio.spec.ts`, `instagram-sugestao.spec.ts`, 1280 e 390 px):** parar, tentar de novo, excluir com confirmação e cancelamento, "Parar e excluir", aviso do PDF, painel do Instagram; prints em `screenshots/`.
- **Agente real:** `node estudio/ligar.mjs` com um trabalho de verdade, parado pela tela; lista de processos antes e depois (`Get-CimInstance Win32_Process` no Windows, `ps` fora dele) sem `claude` nem navegador do trabalho (C1).
