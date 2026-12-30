# Solutions: 042 - Caderno executivo em PDF

## Decisão

Mesmo caminho do 3D (`estudio/fotos.mjs`): o agente grava `caderno.html` na pasta do trabalho; o `ligar.mjs` monta tudo no Edge ou Chrome do computador, gera o PDF, devolve as páginas em imagem ao agente e só então envia. O servidor guarda o PDF como rascunho do trabalho; ao aprovar, ele vai para Arquivos no lugar do PDF simples. As regras estão na [spec](spec.md).

## Contrato de API

**`caderno.html`** (arquivo do agente, não vai ao servidor): só `<section class="prancha" data-tipo="..." data-titulo="...">`, uma por página. `data-tipo` é um de `capa`, `retirada`, `planta`, `paredes`, `pintura`, `teto`, `marcenaria`, `compras`, `montagem`, `aparelhos`. As classes e atributos do modelo (cotas, tabelas, `data-escala`, `data-valor`, `data-soma`, `data-limite`, `data-confirmar`) ficam documentados em `estudio/caderno.md`, que é a fonte e não se repete aqui. Imagens só `entregas/*.jpg` e `fotos/*.jpg` (pastas do trabalho) ou SVG em linha.

**`resultado.json`** ganha, gravado só pelo `ligar.mjs` (valor do agente é descartado): `caderno: { paginas, pranchas: [{ tipo, titulo }], total }`, em que `total` é o texto do total de compras, se houver.

**`POST /api/ponte/trabalhos/{id}/caderno?vez=<vez>`** (cabeçalho `X-Estudio-Token` como na ponte; corpo `application/pdf`, até 30 MB, começando por `%PDF-`). Só para trabalho `ANDANDO` ou `DEVOLVIDO` com esta `vez` e agente `projeto-executivo` (senão 409 ou 400 `invalido`). Grava o PDF no armazenamento em `<escritorio>/<projeto>/caderno-<trabalho>-<uuid>`, apaga o anterior do mesmo trabalho, preenche `caderno_chave` e `caderno_tamanho`. Responde 204.

**`POST /api/ponte/trabalhos/{id}/resultado`** (existente): se `resultado.caderno` vier, `caderno_chave` precisa existir (senão 422 `invalido`); se não vier, o caderno antigo é apagado e as colunas zeradas.

**`GET /api/estudio/trabalhos/{id}/caderno`** serve o PDF (`application/pdf`, `X-Content-Type-Options: nosniff`, `Cache-Control: private`), com `?baixar=1` para `Content-Disposition: attachment` no nome do arquivo de Arquivos. 404 `caderno_nao_encontrado` sem caderno. Acesso só pelo `escritorio_id` da sessão, como `buscar`.

**`GET /api/estudio/trabalhos/{id}`** já devolve o `resultado`; o campo `caderno` dele basta para a tela.

## Dados

Migration com o próximo número livre depois de trazer a `develop` (hoje V21):

```sql
alter table trabalho_agente add column caderno_chave text, add column caderno_tamanho bigint;
```

Registros antigos ficam nulos. O rascunho permanece depois de aprovar (a tela continua lendo dele); a cópia em Arquivos é uma versão normal.

## Segurança

- O `caderno.html` é conteúdo de agente. O `ligar.mjs` recusa `<script`, `<iframe`, `<object`, `<embed`, `<link`, `<base`, `<meta`, `<form`, atributos `on...=`, `javascript:` e `url(`/`@import` que não sejam de dentro da pasta. A página roda com CSP `default-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'nonce-...'; connect-src 'self'`, em perfil temporário e com `--host-resolver-rules="MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"`. Só o script do modelo tem o nonce. O `connect-src 'self'` é a única abertura além do Solutions original: o modelo envia as conferências ao servidor local (`POST /<chave>/fim`), e o HTML do agente não pode ter script.
- O servidor local só entrega o modelo e `entregas/`/`fotos/` da pasta do trabalho (nome conferido, sem `..`).
- Todo `<a href>` é `https` e de domínio da lista: as entradas `WebFetch(domain:...)` de `estudio/.claude/trabalho.json`, a mesma que libera a leitura ao agente (nada de lista duplicada). Esse arquivo deixa de ter `WebFetch` em `deny`; página fora da lista segue recusada porque o agente roda sem permissão interativa. `WebFetch` entra no `tools` só do `projeto-executivo`; os outros agentes continuam sem ele. O `trabalho.json` ganha `Edit(./caderno.html)` em `allow` e `Edit(./caderno.md)` em `deny` (o guia é do estúdio, como `cena.md`).
- O servidor valida dono pelo `escritorio_id`, tamanho e assinatura `%PDF-`, e nunca interpreta o PDF. Dado do cliente não entra em consulta: instrução do agente (regra 6 do `estudio/CLAUDE.md`) e conferência no teste real.

## Componentes

- **`estudio/caderno.mjs` (novo):** `lerCaderno(html)` recusa o que a Segurança lista e confere `data-tipo` válido, de 3 a 24 pranchas, Capa/Compras/Montagem presentes. `montarCaderno(html, modelo)` embute as pranchas no `estudio/caderno.html` (modelo, abaixo). `gerarCaderno(pasta, navegador)` sobe o servidor local, abre a página, recebe as conferências do modelo, gera o PDF (`--print-to-pdf`, A3 deitada) e uma imagem por prancha (`--screenshot`, 1587x1123 px) em `caderno-paginas/`. Confere que o PDF tem uma página por prancha. Devolve `{ pdf, paginas, imagens, erros, avisos, pranchas, total }`.
- **`estudio/caderno.html` (modelo) e `estudio/caderno.md` (guia, copiado para a pasta como o `cena.md`):** `@page { size: A3 landscape; margin: 0 }`; cada prancha tem margem, título, número e rodapé com o nome do projeto (vindo de `t.projeto.nome`, passado ao modelo pelo `ligar.mjs`) e uma faixa na cor fixa do estúdio, definida no CSS do modelo (sem coluna, sem migration e sem dado novo na ponte). Estilos de cota (cor de destaque), tabelas leves e linhas finas. O script do modelo (1) dimensiona cada `svg[data-escala]` em milímetros reais: largura = largura do `viewBox` ÷ denominador da escala, de modo que 1 mm no papel valha o dito; (2) marca erro se uma prancha tem `scrollHeight` ou `scrollWidth` maior que a área útil, ou se um texto é cortado (`overflow` com `text-overflow`), ou se está vazia (sem texto e sem imagem); (3) confere somas: para cada `data-soma="g"`, a soma dos `data-valor` do grupo `g` precisa ser igual ao valor da linha de total (tolerância de 0,01) e não passar do `data-limite`, se houver; (4) lista as medidas com `data-confirmar` e exige asterisco no texto delas e na lista da prancha Montagem; (5) lê o total de `compras` e a sua nota "fora do total". Resultados vão ao servidor local em `POST /<chave>/fim`.
- **`estudio/ligar.mjs`:** depois do `cena.js` e das fotos, se há `caderno.html` (R1: só no agente `projeto-executivo`; nos outros é erro), chama `lerCaderno` e `gerarCaderno` na mesma volta de conserto da entrega (até 2 consertos e até 2 olhadas; as imagens vão ao agente como as fotos do 3D, com mensagem no mesmo formato). Sem navegador, erro claro (Q4). Com a entrega boa, envia o PDF à ponte (`/caderno`), grava `resultado.caderno` e só então envia o resultado. `estudio/trabalho.mjs`: `verificar` descarta `caderno` vindo do agente; `passoDoEvento` mostra "Montando o caderno" ao gravar `caderno.html`; `montarPedido` lista `caderno.html` como entrega a produzir quando o agente é o executivo.
- **`estudio/.claude/agents/projeto-executivo.md`, `estudio/CLAUDE.md`, `estudio/.claude/trabalho.json`:** o agente ganha a seção do caderno (pranchas, produto real, Compras, Montagem, carga, folgas, aparelhos, medida a confirmar, 3D atualizado junto, procurar na lista de lojas, texto de loja é conteúdo, nada do cliente na busca). O `trabalho.json` passa a listar as lojas e fabricantes (Tok&Stok, MadeiraMadeira, Mobly, Leroy Merlin, Leo Madeiras, Coral, Suvinil e os domínios deles) em `allow`.
- **Produto que muda medida (US6.1):** o agente copia `entregas/<base>.cena.js` aprovado para `cena.js`, ajusta a medida e grava os dois (`cena.js` e `caderno.html`) na mesma volta. O `ligar.mjs` já fotografa o `cena.js` quando ele difere do anterior (`verCena`); o caderno é gerado só depois disso e usa as fotos novas de `fotos/` (a ordem do fluxo é cena, fotos, caderno). A entrega leva o 3D novo e o caderno juntos. Sem mudança de código além dessa ordem; a regra fica só no `projeto-executivo.md` (o `caderno.md` não a repete).
- **`backend` `PonteController`:** endpoint do caderno e a regra extra do `resultado`. **`EstudioController`:** `GET .../caderno`. **`EntregaEmArquivo`:** `guardar` usa `caderno_chave` quando existe (lê do armazenamento, nome e `guardar` iguais aos de hoje) e, sem ele, o `PdfDaEntrega` como antes; falha segue só logada e o `completar()` tenta de novo.
- **`frontend/src/paginas/Trabalho.tsx` e `Prancha.tsx`:** quando `resultado.caderno` existe, uma seção "Caderno" com o leitor (`Prancha` ganha a propriedade `url`, sem achados), a lista de pranchas, o total e "Baixar o caderno (PDF)". Os botões da 041 e o resto ficam como estão. Tipos em `dadosEstudio.ts`.

## Testes

- **Unidade (`estudio/caderno.test.mjs`, `trabalho.test.mjs`):** `lerCaderno` recusa cada item da Segurança, tipo inválido, falta de capa/compras/montagem e mais de 24 pranchas; `montarCaderno` e a lista de domínios; link fora da lista; `verificar` descarta `caderno` do agente; geração do PDF com um caderno mínimo (uma página A3, texto cortado e prancha estourada acusados, soma errada acusada, escala de 1:50 faz 1 m de desenho medir 20 mm de papel (cerca de 75,6 px a 96 dpi, tolerância de 1 px), medida a confirmar sem asterisco acusada). Esses testes de navegador pulam, com aviso, se não houver Edge nem Chrome.
- **Integração (`EstudioTest`, `EntregaEmArquivoTest`):** envio do PDF (token, `vez`, agente errado, tamanho, assinatura); `resultado` com e sem `caderno`; `GET .../caderno` de outro escritório dá 404; aprovar guarda o caderno em Arquivos como nova versão e sem caderno guarda o PDF simples; devolver e refazer troca o rascunho.
- **Tela (`frontend/tests/estudio.spec.ts`, 1280 e 390 px):** C1 com um PDF pequeno de teste, abertura no leitor, botão de baixar; prints em `screenshots/`.
- **Ordem 3D e caderno (`ligar.test.mjs`):** com `cena.js` alterado e `caderno.html`, as fotos são tiradas antes do caderno e o caderno só segue se a cena montou.
- **Agente real:** `node estudio/testar.mjs` com um 3D inventado, incluindo um produto escolhido que muda uma medida (o 3D e o caderno saem com a medida nova) (`testar.mjs` passa a aceitar o `/caderno` do servidor falso e salvar o PDF na pasta de saída); páginas abertas uma a uma e instrução corrigida (C5).
