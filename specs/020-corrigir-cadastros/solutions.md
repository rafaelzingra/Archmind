# Solutions: 020 - Corrigir cadastros

## Decisão

Duas colunas `arquivado_em` (projeto e cliente), endpoints novos nos controllers que já existem (`ClienteController`, `ProjetoController`) e uma tela de clientes. A edição de projeto da 025 ganha `nome`. Voltar etapa espelha `avancar`, com a mesma checagem da etapa esperada. Descartado: tabela de histórico ou "lixeira"; a coluna basta, e voltar é só limpar o campo.

## Contrato de API

Erros usam o formato de sempre (`ApiException`). Todas as chamadas filtram pelo escritório da sessão.

**Clientes**

- `GET /api/clientes` devolve só ativos; `?arquivados=true` só os arquivados. Cada item: `id, nome, email, telefone, arquivadoEm, projetosAtivos` (número).
- `PUT /api/clientes/{id}` com `nome`, `email`, `telefone` (só os enviados mudam; vazio em e-mail e telefone grava nulo). 200 com o cliente; 400 com erros por campo (`nome`, `email`, `telefone`, mensagens da criação); 404 `cliente_nao_encontrado`; 409 `cliente_arquivado`.
- `POST /api/clientes/{id}/arquivar`: 200 com o cliente; 409 `cliente_com_projeto_ativo` com `projetos: [{id, nome}]` no corpo; 404.
- `POST /api/clientes/{id}/restaurar`: 200 com o cliente; 404.

**Projetos**

- `GET /api/projetos` devolve só ativos; `?arquivados=true` só os arquivados. O item ganha `arquivadoEm` (texto ISO ou nulo). `GET /api/projetos/{id}` abre ativo ou arquivado.
- `PUT /api/projetos/{id}`: aceita também `nome` (obrigatório se enviado, até 120). 409 `projeto_arquivado` se arquivado.
- `POST /api/projetos/{id}/voltar` com `{etapaAtual}`: 200 com o projeto na etapa anterior; 400 etapa inválida; 409 `etapa_desatualizada` (etapa no banco diferente da enviada) ou `primeira_etapa` (Briefing); 409 `projeto_arquivado`; 404. `avancar` também passa a responder 409 `projeto_arquivado`.
- `POST /api/projetos/{id}/arquivar`: 200 com o projeto; 409 `agente_trabalhando` se existir trabalho em `ANDANDO` ou `DEVOLVIDO`; 404.
- `POST /api/projetos/{id}/restaurar`: 200 com o projeto, e o cliente dele volta junto se estava arquivado; 404.

**Recusa em itens novos.** Estas criações respondem 409 `projeto_arquivado` quando o projeto informado está arquivado: pedido de trabalho ao agente (`POST /api/estudio/trabalhos`), envio de arquivo, tarefa, compromisso e conta. O aceite de cotação não é afetado, porque cria projeto novo. Editar ou receber conta existente continua permitido (R3).

**Sugestão do Estúdio.** A consulta de "próximo agente" (`EstudioController`, projetos na etapa do agente) e o `prazos` da agenda ignoram projeto arquivado.

## Dados

Migration `V<próximo livre>__cadastros_arquivaveis.sql` (conferir a `develop` e as `feat/*` abertas):

- `alter table projeto add column arquivado_em timestamptz;`
- `alter table cliente add column arquivado_em timestamptz;`
- Índices parciais não são necessários neste volume.

Relógio: o `Clock` injetado, como em `ProjetoServico`.

## Segurança

- Toda consulta e `update` leva `escritorio_id` da sessão; id de outro escritório responde 404, igual a inexistente.
- A conferência do agente e a gravação de `arquivado_em` ficam em um só `update ... where not exists (select 1 from trabalho_agente ...)`, e o número de linhas afetadas decide entre 200 e 409 (sem corrida com a criação de trabalho, que confere `arquivado_em is null` na própria instrução de `insert ... select`).
- Os textos de erro de `projetos` mostram só nomes do mesmo escritório.

## Componentes

- **Backend:**
  - `ClienteController`: filtro por arquivados, `PUT`, `arquivar`, `restaurar`.
  - `ProjetoController`: `SELECT` com `arquivado_em` e filtro, `voltar` (método de `Etapa.anterior()` ao lado de `proxima()`), `arquivar`, `restaurar`, `nome` no `PUT`, guarda `projeto_arquivado` em editar e avançar.
  - Guardas de criação em `EstudioController`, `ArquivoController`, `TarefaController`, `AgendaController` e `ContasController`: onde hoje conferem que o projeto existe no escritório, conferem também que não está arquivado (um ponto comum, método `ProjetoServico.exigirAtivo(id, escritorio)`).
  - `AgendaController` (prazos) e `EstudioController` (sugestão): `arquivado_em is null`.
- **Frontend:**
  - `Projeto.tsx`: "Voltar para <etapa>" e "Arquivar" (cada um com `Janela` de confirmação), faixa de arquivado e "Trazer de volta"; `EditarDados` ganha nome do projeto e os campos do cliente (a gravação do cliente usa `PUT /api/clientes/{id}`; se o cliente falhar, nada do projeto é perdido e o erro aparece no campo).
  - `Projetos.tsx`: links "Arquivados" e "Clientes"; lista de arquivados reaproveita o item da lista.
  - `Clientes.tsx` novo (`/clientes`, rota em `App.tsx`, sem item no menu): lista, editar, arquivar, arquivados.
  - `etapas.ts`: `etapaAnterior`; tipos de `Projeto` e `Cliente` com `arquivadoEm`.
- **Documentos:** `docs/regras-de-tela.md` ganha uma linha para as ações discretas, se a seção de ações cobrir o caso.

## Testes

- **Integração (JUnit):** editar cliente (válido, inválido, outro escritório, arquivado); arquivar e restaurar projeto e cliente; recusa por agente `ANDANDO` e `DEVOLVIDO` e aceite com `PRONTO`; recusa de cliente com projeto ativo listando os nomes; restaurar projeto traz o cliente; `voltar` (anda, Briefing, desatualizada); `projeto_arquivado` em editar, avançar, voltar, pedido ao agente, arquivo, tarefa, compromisso e conta nova; conta existente segue editável e aparece no Financeiro; listagens, agenda e sugestão do Estúdio sem arquivados; migration nos dados existentes.
- **Unidade (frontend):** `etapaAnterior`.
- **Tela (Playwright):** fluxos de US1 a US4 com o servidor falso do projeto, nos dois tamanhos (computador e 390 px), recusas com a mensagem do motivo, confirmação com cancelar, sem rolagem horizontal; prints em `screenshots/`.
