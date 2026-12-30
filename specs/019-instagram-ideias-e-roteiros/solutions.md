# Solutions: 019 - Instagram: ideias e roteiros

## Decisão

Um agente novo do Estúdio (`instagram`), com o mesmo caminho dos outros (ponte, `ligar.mjs`, rascunho no servidor), mas sem projeto. A tela Instagram pede, lê e decide por endpoints do titular; as tabelas de roteiro são as da 032. Enquadra-se em `docs/arquitetura.md`; não precisa de ADR. Alternativas no [Grill](grill.md) (Q1, Q7). Regras na [spec](spec.md).

## Contrato de API

Todos exigem o titular (equipe: 403) e filtram pelo `escritorio_id` da sessão. Trabalho inexistente ou de outro escritório, ou que não é do agente `instagram`: 404 `sugestao_nao_encontrada`.

- **`GET /api/instagram`** (existente) ganha `sugestao`: `null` ou `{ id, estado, passo, erro, rodada, assunto, ligado, ideias }` do trabalho `instagram` mais novo que não esteja `APROVADO`. `ideias` só em `PRONTO`: `[{ n, titulo, formato, motivo, cenas: [{ quando, texto }] }]`, `n` de 1 a 3. `ligado` é o sinal do programa do Estúdio (como `GET /api/estudio`). `vazio` continua valendo só para semana, publicação e roteiro.
- **`POST /api/instagram/sugestoes`** `{ assunto }` (opcional, até 300; mais: 400 `campos.assunto` = "Escreva até 300 caracteres"). Cria o trabalho (`pedido` = "Sugerir roteiros para o Instagram" ou o mesmo com ": <assunto>"). Com outro em `ANDANDO`, `PRONTO` ou `DEVOLVIDO` no escritório: 409 `sugestao_em_andamento`. A regra é garantida pelo banco (índice único parcial, em Dados): o insert que colidir vira o mesmo 409, então dois pedidos simultâneos criam um só. 201 com a `sugestao`. `FALHOU` e `APROVADO` não bloqueiam.
- **`POST /api/instagram/sugestoes/{id}/aprovar`** `{ ideias: [n, ...] }`: de 1 a 3 números distintos entre os de `ideias`, senão 400 `campos.ideias` = "Marque ao menos uma ideia". Em transação, trava o trabalho; só `PRONTO` (senão 409 `estado_mudou`); cria um roteiro por ideia com `fonte = 'AGENTE'` (roteiro e cenas), marca `APROVADO`. Não cria tarefa nem chama outro agente. 200 com `{ roteiros: [mesma forma de GET /api/instagram] }`.
- **`POST /api/instagram/sugestoes/{id}/devolver`** `{ comentario }` (1 a 4000, como o Estúdio): mesma regra do `devolver` do Estúdio (estado `DEVOLVIDO`, `rodada` + 1, comentário guardado). Só `PRONTO`. 200 com a `sugestao`.
- **Estúdio:** `POST /api/estudio/trabalhos/{id}/aprovar`, `.../devolver`, `.../decisao` e `.../tentar` em trabalho do `instagram` respondem 409 `use_instagram` (o `tentar` reativaria um `FALHOU` e furaria o índice único). `POST /api/estudio/trabalhos` com agente `instagram` responde 400 `agente`. `GET /api/estudio` devolve `projeto: null` nesses trabalhos e não os considera em `sugestoes`.
- **Leitura pela equipe (`/api/estudio/**` não é restrito ao titular):** em trabalho do `instagram`, `GET /api/estudio` e `GET /api/estudio/trabalhos/{id}` só mostram `resultado`, `comentario`, `decisoes` e o assunto ao titular. Para quem não é titular, `resultado` e `comentario` vêm `null`, `decisoes` vem `{}`, `temResultado` vem `false` e `titulo` vem "Sugestão de roteiros para o Instagram" (sem o assunto). Estado, passo e erro continuam visíveis. A regra fica num ponto só, usado por `resumo` e `completo` no `EstudioController`.

**Ponte (`POST /api/ponte/proximo`), só para trabalho sem projeto:** `projeto` vem `null`, `arquivos` e `entregas` vêm vazios, e entra `escritorio`:

```json
{ "projetos": [{ "rotulo": "Projeto A", "etapa": "EXECUTIVO", "areaM2": 60, "entregas": [{ "agente": "...", "resumo": "...", "observacao": "..." }] }],
  "instagram": { "semanas": [...], "publicacoes": [...], "roteiros": [{ "titulo": "...", "formato": "..." }] },
  "proibidos": ["nomes de projeto e de cliente"] }
```

Até 10 projetos (os mais recentes), cada um com até 5 entregas `APROVADO` (só `resumo` e `observacao`, nunca `desenho`, `cena` nem `volumes`). `semanas` e `publicacoes` têm a forma de `GET /api/instagram` e só existem as informadas, com a `fonte` de cada uma (para a 018 entrar sem mudança). `proibidos` é para o `ligar.mjs` conferir; não vai ao agente.

**`resultado.json` do agente `instagram`:** `resumo`, `observacao` (obrigatória quando não há números) e `roteiros`: exatamente 3 `{ titulo, formato, motivo, cenas: [{ quando, texto }] }`, com os limites da R2. O `ligar.mjs` confere (`verificar`) e recusa nome de `proibidos` (sem diferenciar maiúsculas e acentos), "R$", e-mail e telefone em qualquer texto; o servidor repete limites e `proibidos` em `POST /api/ponte/trabalhos/{id}/resultado` (422 `invalido`, `campos.roteiros`). Outros agentes que mandarem `roteiros` têm o campo descartado.

## Dados

Migration com o próximo número livre depois de trazer a `develop` (hoje V22):

```sql
alter table trabalho_agente alter column projeto_id drop not null;
alter table instagram_roteiro drop constraint <check de fonte>, add check (fonte in ('MANUAL','API','AGENTE'));
alter table instagram_cena drop constraint <check de fonte>, add check (fonte in ('MANUAL','API','AGENTE'));
```

(nomes dos checks conferidos na hora; o Postgres os gerou sem nome.) E o índice que torna atômica a regra de um pedido por vez:

```sql
create unique index trabalho_instagram_aberto on trabalho_agente (escritorio_id)
    where agente = 'instagram' and estado in ('ANDANDO', 'PRONTO', 'DEVOLVIDO');
```

O `InstagramController` consulta antes (para a mensagem) e trata a violação do índice no insert como o mesmo 409. A tarefa de gravação nasce como na 032, sem projeto. `GET /api/instagram` devolve `fonte` em cada roteiro para a marca "Sugestão do agente".

## Segurança

- Rotas em `/api/instagram/**` já são só do titular (`SegurancaConfig`); nada novo.
- O trabalho `instagram` é filtrado por `escritorio_id` em toda consulta. Os dados que vão à ponte são só do escritório do trabalho.
- Nome de projeto e de cliente vão ao `ligar.mjs` (o computador dela) e nunca ao `pedido.md`; texto de projeto sai ao agente já sem nome. O agente roda sem Bash e a pesquisa na web segue a regra 6 do `estudio/CLAUDE.md`.
- Textos do agente são renderizados como texto na tela; as cenas gravadas respeitam os limites da R2 por validação do servidor, não da tela.

## Componentes

- **`Agente`:** `INSTAGRAM("instagram", "Agente de Instagram", List.of())`, sem etapas e sem próximo. `sugestoes()` pula agente sem etapa (o `in ()` quebraria).
- **`EstudioController`, `PonteController`, `EntregaEmArquivo`:** `join projeto` vira `left join`; `resumo` devolve `projeto: null`; `EntregaEmArquivo` ignora trabalho sem projeto; `PonteController` monta `escritorio` e `proibidos`.
- **`InstagramController`:** os endpoints novos e `sugestao` no `GET`. Reaproveita a regra do `devolver` do Estúdio por método comum.
- **`estudio/.claude/agents/instagram.md` (novo):** tools `Read, Glob, Grep, Write, Edit, WebSearch`. Ensina: três ideias específicas, motivo ligado a projeto ou número, cenas curtas com tempo, formatos do Instagram, linguagem de arquiteta falando com cliente, sem número inventado, sem nome/valor/endereço, não repetir roteiro existente, projeto só por tipo e solução.
- **`estudio/trabalho.mjs`, `ligar.mjs`:** `montarPedido` sem a seção de projeto e com `escritorio` quando o projeto é nulo; `verificar` conhece `roteiros` e `proibidos`; pasta do trabalho sem `recebido/` de projeto. `estudio/CLAUDE.md` ganha a linha do campo `roteiros` na tabela.
- **Frontend:** `Instagram.tsx` ganha o painel "Roteiros sugeridos" (acima de "Roteiros"); `JanelaInstagram.tsx` ganha a janela do assunto e a de devolver; `dadosInstagram.ts` os tipos e o texto do estado. `Trabalho.tsx`/`Estudio.tsx` aceitam `projeto: null` ("Escritório") e, no trabalho `instagram`, mostram o aviso com o link para `/instagram` (titular) ou "Este trabalho é conferido pela titular, na tela Instagram", sem link e sem conteúdo (equipe). `PedirTrabalho` e `AbaAgentes` não oferecem o agente.

## Testes

- **Backend (`InstagramSugestaoTest`):** pedir (feliz, assunto longo, repetido em andamento, após `FALHOU`, dois pedidos simultâneos do mesmo escritório criam um só e o outro recebe 409, com threads e `CountDownLatch`); equipe lendo `GET /api/estudio` e `GET /api/estudio/trabalhos/{id}` (sem `resultado`, `comentario` nem assunto, título genérico) e titular lendo tudo; `tentar` do Estúdio no agente novo (409); aprovar (feliz, uma só vez em dois cliques, ideia inexistente, nenhuma marcada, fora de `PRONTO`); devolver; 403 da equipe e 404 de outro escritório em todas as rotas; ponte (`projeto` nulo, projetos anônimos, só `APROVADO`, `proibidos`); `resultado` (três ideias, duas ou quatro, limite, nome de cliente, descarte do campo em outro agente); regressão do Estúdio (lista, aprovar de outro agente, `sugestoes`, `EntregaEmArquivo`).
- **Unidade (`trabalho.test.mjs`):** `verificar` com `roteiros` e `proibidos` (maiúsculas, acento, "R$", e-mail); `montarPedido` sem projeto.
- **Tela (Playwright, `page.route`, 1280 e 390 px):** C1 a C4, os estados do painel, prints em `screenshots/` comparados com o protótipo; unidade de `dadosInstagram.ts`.
- **Agente real:** `node estudio/testar.mjs` com dados inventados, com e sem números (`testar.mjs` ganha o pedido sem projeto); instrução corrigida até as ideias saírem específicas e limpas (C5).
