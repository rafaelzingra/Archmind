# Solutions: 025 - Projeto igual ao protótipo

## Decisão

Servidor: quatro colunas novas em `projeto` e um `PUT` para editar os dados e a planta. Tela: cartões, cabeçalho, faixa de etapas e abas novas, com tarefas, compromissos e contas filtrados no navegador pelas APIs existentes. Cabe em `docs/arquitetura.md`; sem ADR. Alternativa descartada: filtros por projeto no servidor (Grill Q4).

## Contrato de API

`Projeto` (resposta de `GET /api/projetos`, `GET /api/projetos/{id}`, `POST`, `PUT` e `avancar`) ganha:

- `tipo` (texto ou `null`), `local` (texto ou `null`), `marcoRotulo` (texto, nunca nulo; padrão "Entrega").
- `planta`: `null` ou `{arquivoId, versao, nome}`, com a versão atual do arquivo, só se a extensão da versão atual for `png`, `jpg` ou `jpeg`. O link da imagem vem de `GET /api/projetos/{id}/arquivos/{arquivoId}/versoes/{versao}/link` (004).

`POST /api/projetos` aceita `tipo`, `local` e `marcoRotulo` opcionais. Sem `marcoRotulo`, grava "Entrega".

`PUT /api/projetos/{id}` (novo, JSON): `{tipo?, local?, marcoRotulo?, plantaArquivoId?}` e muda só o que vier. O corpo é lido como `Map` (como em `ContasController.criar`), pois com `record` ausente e `null` não se distinguem.

- `tipo` e `local`: texto vazio limpa; ausente mantém.
- `marcoRotulo`: vazio volta a "Entrega".
- `plantaArquivoId`: UUID define (só extensões `png`, `jpg` e `jpeg`, as de `TiposDeArquivo.abreNaTela` sem `pdf`); `null` explícito remove; ausente mantém.
- 200 `Projeto`; 400 por campo (`tipo` "O tipo pode ter até 60 caracteres", `local` até 120, `marcoRotulo` até 40, `plantaArquivoId` "Escolha uma imagem PNG ou JPG do projeto" para formato inválido ou UUID malformado); 404 `projeto_nao_encontrado`; 404 `arquivo_nao_encontrado` se o arquivo não for deste projeto e escritório.
- Equipe e titular podem editar, como já vale para projetos.

Nada muda em tarefas, compromissos, contas e arquivos. A tela usa `GET /api/tarefas`, `GET /api/agenda?de=hoje&ate=hoje+41` (42 dias contando hoje, o máximo aceito), `GET /api/contas` (só titular), `PATCH /api/tarefas/{id}` para concluir, `GET /api/projetos/{id}/arquivos` e o link de versão.

## Dados

Migration com o próximo número livre:

- `alter table projeto add column tipo text check (char_length(tipo) <= 60)`
- `add column local text check (char_length(local) <= 120)`
- `add column marco_rotulo text not null default 'Entrega' check (char_length(marco_rotulo) <= 40)`
- `add column planta_arquivo_id uuid references arquivo (id) on delete set null`

Sem backfill. A planta aponta para o arquivo; a versão atual é a de maior número em `arquivo_versao`; a extensão dela decide se ainda é PNG ou JPG (senão `planta` volta `null`).

## Segurança

Todas as consultas continuam filtradas pelo escritório da sessão. O arquivo da planta é conferido por `arquivo.projeto_id` e `escritorio_id` antes de gravar. A imagem só abre por link temporário. Tipo, local e rótulo são renderizados como texto. A equipe nunca chama `/api/contas`.

## Componentes

- **backend:** `ProjetoController` (`SELECT`, `mapear`, `PUT`, validações; `planta` por consulta à versão atual), `ProjetoServico.NovoProjeto` (campos novos), migration, `ProjetosTest`.
- **frontend:**
  - `etapas.ts`: tipo `Projeto` com os campos novos e `situacaoEtapa(etapa, atual)` ("Concluída", "Em andamento", "A fazer").
  - `Projetos.tsx`: cartões; formulário "Novo projeto" com os campos novos. `Planta.tsx`: imagem pelo link temporário, com o desenho simples (SVG) como padrão e em falha.
  - `Projeto.tsx`: cabeçalho, faixa de etapas, "Editar dados" (em `Janela.tsx`), abas com `?aba=arquivos|agentes|financeiro`, `resumo` aceito como Visão geral; para a equipe, `?aba=financeiro` cai na Visão geral e `/api/contas` não é chamada.
  - `VisaoGeralProjeto.tsx` (tarefas e compromissos, cada seção com seu carregamento, erro e "Tentar de novo") e `FinanceiroProjeto.tsx` (contas do mês).
  - `AbaArquivos.tsx`: "Usar como planta" e "Remover planta"; a janela de "Abrir" mostra nome, versão, prévia e "Baixar".
  - "Nova tarefa" é trabalho novo: hoje o `Layout` só guarda `novoAberto` em `useState` e o `Novo` não recebe tipo. Criar um contexto no `Layout` (`useNovo().abrir(tipo)`) e uma prop de tipo inicial no `Novo`; o projeto continua vindo da rota (024).

## Testes

- **Servidor (`ProjetosTest`, Testcontainers):** POST e PUT com os campos (limpar, manter, padrão do rótulo), limites, planta válida (`png`, `jpg`, `jpeg`), remoção, PDF recusado, `plantaArquivoId` malformado (400 no campo), arquivo de outro projeto e de outro escritório (404), `planta` null quando a versão atual deixa de ser imagem, 401 e isolamento (C10).
- **Tela (Playwright, `page.route`):** C1 a C9 e C11 (C6 confere a chamada `de=hoje&ate=hoje+41` e inclui "Nova tarefa" abrindo o Novo em Tarefa com o projeto), titular e equipe, computador e celular; imagens de teste servidas por rota. Atualizar `projetos.spec.ts` e o teste do resumo antigo. Prints em `screenshots/`, por script temporário apagado depois, comparados com o protótipo (celular rolando a janela).
