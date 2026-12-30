# Solutions: 041 - Ambiente atual e propostas

## Decisão

Tudo roda sobre o que existe: o mesmo trabalho em rodadas (`devolver`), o `cena.js` da rodada anterior (`anterior.cena`) e o `versoes` do palco, que já cria um botão por versão e fotografa cada uma. Entram só o campo `fase` e as `propostas` no `resultado.json`, duas colunas no trabalho (`escolha`, `fase_pedida`), a escolha na aprovação e as conferências em `estudio/trabalho.mjs`. As regras estão na [spec](spec.md).

## Contrato de API

**`resultado.json`** (conferido em `estudio/trabalho.mjs`; o servidor guarda como vier):

- `fase`: `"atual"` ou `"propostas"`; ausente em trabalho sem fase.
- `propostas`: `[{ "id", "nome", "ideia", "porque", "ganha", "perde" }]`, só na fase `propostas`, exatamente 2. `id` é minúsculo, sem espaço, diferente de `atual` e igual ao `id` de uma versão do `cena.js`. Textos até 1.500 caracteres, `nome` até 60.
- `cena` (o que o `ligar.mjs` envia) ganha `versoes`: lista dos ids de versão do `cena.js`. Cada foto de `cena.fotos` ganha `versao`: o id da versão fotografada, ou nulo sem versões.

**`POST /api/estudio/trabalhos/{id}/devolver`** aceita `{ comentario?, propostas? }`.

- `propostas: true`: só com `resultado.fase = "atual"` (senão 409 `fase_errada`); comentário opcional; grava `fase_pedida = 'propostas'`.
- Sem `propostas`: como hoje (comentário obrigatório); `fase_pedida` volta a nulo.
- Nos dois casos `escolha` volta a nulo e a rodada sobe.

**`POST /api/estudio/trabalhos/{id}/aprovar`** aceita também `{ escolha? }`.

- `resultado.fase = "atual"`: 409 `fase_atual`.
- `resultado.fase = "propostas"`: `escolha` precisa ser o `id` de uma proposta, senão 400 `invalido` com `{ escolha: "Escolha uma proposta" }` (o padrão do projeto para campo inválido). A escolha é gravada junto da aprovação, e o texto que o próximo agente recebe (`instrucoes`) ganha: `Ela escolheu a proposta "<nome>" (versão <id> do 3D): <ideia>. Siga só ela; a outra proposta e a versão Atual servem de referência.`
- Sem fase: `escolha` enviada é 400 `invalido`; como hoje, sem ela.

**`GET /api/estudio/trabalhos/{id}`** traz `escolha` (id ou nulo). **`POST /api/ponte/proximo`** (o que o `ligar.mjs` recebe) traz `fasePedida` e, em cada item de `entregas`, `escolha`.

## Dados

Migration com o próximo número livre depois de trazer a `develop` (hoje V20):

```sql
alter table trabalho_agente add column escolha text, add column fase_pedida text;
```

Registros antigos ficam com nulo nas duas. Sem backfill.

## Segurança

Nada de limite novo: as colunas pertencem ao trabalho, e o servidor continua buscando o trabalho por `escritorio_id` da sessão (`buscar`/`exigir`). `escolha` é validada contra as propostas do `resultado` guardado, nunca aceita solta. O `cena.js` continua rodando só no palco com `sandbox`; texto de proposta é renderizado como texto (`rico`, já usado nas entregas), e no PDF passa por `limpo`/`rico` como o resto. O pedido do próximo agente trata a escolha como dado, e o nome da proposta vai entre aspas dentro do `instrucoes`.

## Componentes

- **`estudio/trabalho.mjs`:** `verificar` confere `fase` e `propostas` (R2, tamanhos e ids distintos). Novas `verificarFase(r, t)`: `fasePedida = 'propostas'` exige `fase = propostas`; comentário comum sobre `anterior.fase = atual` exige `atual`; sobre `propostas` exige `propostas`; `fase` exige `cena`. E `verificarVersoes(r, versoes, t)`: os ids das propostas existem em `versoes`, e `atual` existe sempre que `anterior.fase = atual` ou `anterior.cena.versoes` já tinha `atual`. Como cada rodada grava `cena.versoes`, a versão "Atual" não some numa rodada de propostas devolvida com comentário. `vincularArquivos` copia `fase` e `propostas`. `montarPedido` escreve a linha da fase ("Ela confirmou o ambiente atual: entregue agora as duas propostas" ou "Corrija o ambiente atual e entregue de novo, ainda na fase atual"). `prepararEntregas` põe `escolha` e o texto da proposta no `.json` da entrega.
- **`estudio/fotos.mjs` e `frontend/palco/palco.js`:** a mensagem `montada` inclui `versoes` (ids) e cada foto leva `versao`; `fotografar` devolve os dois.
- **`estudio/ligar.mjs`:** chama `verificarFase` e `verificarVersoes` na mesma volta de conserto da entrega (até 2 consertos); grava `cena.versoes` e `versao` em cada foto; `FOTOS_NA_ENTREGA` (16 no total) é trocado por seleção por versão: as 5 primeiras vistas mais a noturna, no máximo 6 por versão (18 com 3 versões), sem cortar a noturna. Antes de enviar, soma o tamanho em base64 das fotos e, se passar de 5 MB, reduz as vistas por versão (5, 4, 3, 2 e 1, mantendo sempre a primeira vista e a noturna, ou seja, no mínimo 2 fotos por versão) até caber; se nem assim couber, avisa até 7 MB e dá erro claro acima disso, com folga sob o `RESULTADO_MAXIMO` de 8 MB, que devolve 422. Não recomprime imagem.
- **`backend` `EstudioController`:** `devolver` e `aprovar` como no contrato; `COMPLETO` seleciona `escolha`; `instrucoes()` recebe a proposta. **`PonteController`:** `fasePedida` e `escolha`. **`PdfDaEntrega`:** com `escolha`, seção "Proposta escolhida" (nome e ideia) e só as fotos da versão escolhida (e as sem `versao`).
- **`frontend/src/paginas/Trabalho.tsx`:** etiqueta da fase, cartões das propostas com "Escolher esta proposta" (radio), botão "Está certo, fazer as propostas" na fase `atual`, "Aprovar" desabilitado sem escolha; sem "Aprovar" na fase `atual`. Tipos em `dadosEstudio.ts`. Lista do Estúdio não muda.
- **Agentes** (`estudio/.claude/agents/design-3d.md`, `projeto-executivo.md`) e `estudio/CLAUDE.md` (tabela de campos) ensinam as fases: entender o espaço, quando usar cada fase, propostas realmente diferentes, método pedido, mudança que atualiza tudo, e o executivo seguir só a escolhida (usando só essa versão do `cena.js`). `estudio/cena.md` ganha uma frase sobre `versoes` para propostas.

## Testes

- **Unidade (`estudio/trabalho.test.mjs`):** `verificar` recusa fase inválida, propostas fora de 2, ids repetidos ou `atual`; `verificarFase` e `verificarVersoes` em cada caso da spec, incluindo "Atual" ausente numa rodada de propostas devolvida com comentário; seleção de fotos com 3 versões e muitas vistas (noturna preservada, total abaixo de 5 MB); `montarPedido` e `prepararEntregas` com fase e escolha.
- **Integração (`EstudioTest`, `PdfDaEntregaTest`):** `devolver` com `propostas`; 409 `fase_errada` e `fase_atual`; 400 `invalido` sem escolha; escolha gravada e presente no `instrucoes` do executivo e em `/api/ponte`; entrega sem fase igual a hoje; PDF com a proposta e só as fotos dela.
- **Tela (`frontend/tests/estudio.spec.ts`, 1280 e 390 px):** C1 e C2, com prints em `screenshots/` da fase atual e da fase propostas, no computador e no celular.
- **Agente real:** `node estudio/testar.mjs` com dados inventados nas três fases; as fotos são abertas e a instrução do agente corrigida (C6).
