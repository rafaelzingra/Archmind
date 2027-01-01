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

- `GET /api/projetos` devolve só ativos; `?arquivados=true` só os arquivados. O item ganha `arquivadoEm` (texto ISO ou nulo) e `cliente.arquivadoEm`, para a confirmação de "Trazer de volta" avisar que o cliente arquivado volta junto. `GET /api/projetos/{id}` abre ativo ou arquivado.
- `PUT /api/projetos/{id}`: aceita também `nome` (obrigatório se enviado, até 120). 409 `projeto_arquivado` se arquivado.
- `POST /api/projetos/{id}/voltar` com `{etapaAtual}`: 200 com o projeto na etapa anterior; 400 etapa inválida; 409 `etapa_desatualizada` (etapa no banco diferente da enviada) ou `primeira_etapa` (Briefing); 409 `projeto_arquivado`; 404. `avancar` também passa a responder 409 `projeto_arquivado`.
- `POST /api/projetos/{id}/arquivar`: 200 com o projeto; 409 `agente_trabalhando` se existir trabalho em `ANDANDO` ou `DEVOLVIDO`; 404.
- `POST /api/projetos/{id}/restaurar`: 200 com o projeto, e o cliente dele volta junto se estava arquivado; 404.

**Recusa em itens novos.** Estas criações respondem 409 `projeto_arquivado` quando o projeto informado está arquivado: pedido de trabalho ao agente (`POST /api/estudio/trabalhos`), envio de arquivo, tarefa, compromisso e conta. O aceite de cotação não é afetado, porque cria projeto novo. Editar ou receber conta existente continua permitido (R3).

**Itens existentes.** A regra é: recusa 409 `projeto_arquivado` quando o `projetoId` informado está arquivado **e é diferente do atual** do item. Vale para a edição de compromisso (`AgendaController.validar` é compartilhado por criar e `PUT`, então o guarda recebe o projeto atual), tarefa (`PATCH`) e conta. Item que já aponta para o arquivado continua editável sem mudar o projeto; mover para um arquivado é recusado. Hoje só o `PUT` de compromisso troca o projeto: o `PATCH` de tarefa e o de conta não aceitam `projetoId`, então neles não há o que recusar (o item segue editável).

**Trabalhos do Estúdio.** Os quatro endpoints `POST /api/estudio/trabalhos/{id}/devolver`, `.../tentar`, `.../decisao` e `.../aprovar` respondem 409 `projeto_arquivado` quando o projeto do trabalho está arquivado. A conferência é a primeira coisa de cada um, antes de qualquer escrita (`aprovar` insere tarefas no projeto e chama `criar` para o próximo agente, e nada disso pode acontecer), para nenhum agente voltar a trabalhar nele (R4). Trabalho `PRONTO` pendente não impede arquivar; a lista do Estúdio e o Painel deixam de mostrá-lo como pendência enquanto o projeto estiver arquivado e voltam a mostrá-lo ao trazer o projeto de volta.

**Cliente arquivado.** `POST /api/projetos` (e `ProjetoServico.criar`) com `clienteId` de cliente arquivado responde 409 `cliente_arquivado`.

**Sugestão do Estúdio.** A consulta de "próximo agente" (`EstudioController`, projetos na etapa do agente) e o `prazos` da agenda ignoram projeto arquivado.

## Dados

Migration `V<próximo livre>__cadastros_arquivaveis.sql` (conferir a `develop` e as `feat/*` abertas):

- `alter table projeto add column arquivado_em timestamptz;`
- `alter table cliente add column arquivado_em timestamptz;`
- Índices parciais não são necessários neste volume.

Relógio: o `Clock` injetado, como em `ProjetoServico`.

## Segurança

- Toda consulta e `update` leva `escritorio_id` da sessão; id de outro escritório responde 404, igual a inexistente.
- **Corrida (READ COMMITTED não basta):** `arquivar` roda em transação, trava a linha do projeto com `select ... for update`, confere os trabalhos `ANDANDO`/`DEVOLVIDO` e só então grava `arquivado_em`. Todo caminho que põe ou recoloca agente para trabalhar (`criar`, `devolver`, `tentar` do Estúdio) lê o projeto com `for share` na mesma transação e confere `arquivado_em is null`. Assim um espera o outro e o resultado é sempre coerente. Teste de concorrência com duas threads (arquivar e pedir trabalho ao mesmo tempo): no fim ou há trabalho e o projeto não está arquivado, ou está arquivado e o pedido recebeu 409.
- Os textos de erro de `projetos` mostram só nomes do mesmo escritório.

## Componentes

- **Backend:**
  - `ClienteController`: filtro por arquivados, `PUT`, `arquivar`, `restaurar`.
  - `ProjetoController`: `SELECT` com `arquivado_em` e filtro, `voltar` (método de `Etapa.anterior()` ao lado de `proxima()`), `arquivar`, `restaurar`, `nome` no `PUT`, guarda `projeto_arquivado` em editar e avançar.
  - Guardas de criação em `EstudioController`, `ArquivoController`, `TarefaController`, `AgendaController` e `ContasController`: onde hoje conferem que o projeto existe no escritório, conferem também que não está arquivado (método `ProjetoServico.exigirAtivo(id, escritorio, projetoAtualOuNulo)`). Na criação o projeto atual é nulo; na edição de compromisso, tarefa e conta, o guarda só recusa o projeto novo e diferente do atual (regra em "Itens existentes"). `EstudioController` aplica o mesmo em `devolver`, `tentar`, `decisao` e `aprovar`.
  - `AgendaController` (prazos) e `EstudioController` (sugestão): `arquivado_em is null`.
- **Frontend:**
  - `Projeto.tsx`: "Voltar para <etapa>" e "Arquivar" (cada um com `Janela` de confirmação), faixa de arquivado e "Trazer de volta"; `EditarDados` ganha nome do projeto e os campos do cliente (a gravação do cliente usa `PUT /api/clientes/{id}`; se o cliente falhar, nada do projeto é perdido e o erro aparece no campo).
  - `Projetos.tsx`: links "Arquivados" e "Clientes"; lista de arquivados reaproveita o item da lista.
  - `Clientes.tsx` novo (`/clientes`, rota em `App.tsx`, sem item no menu): lista, editar, arquivar, arquivados.
  - `etapas.ts`: `etapaAnterior`; tipos de `Projeto` e `Cliente` com `arquivadoEm`.
- **Documentos:** `docs/regras-de-tela.md` ganha uma linha para as ações discretas, se a seção de ações cobrir o caso.

## Testes

- **Migration:** sem teste próprio. As duas colunas `arquivado_em` são nulas e sem default, então os dados existentes nascem ativos; a suíte já roda o Flyway inteiro.
- **Integração (JUnit):** editar cliente (válido, inválido, outro escritório, arquivado); arquivar e restaurar projeto e cliente; recusa por agente `ANDANDO` e `DEVOLVIDO` e aceite com `PRONTO`; recusa de cliente com projeto ativo listando os nomes; restaurar projeto traz o cliente; `voltar` (anda, Briefing, desatualizada); `projeto_arquivado` em editar, avançar, voltar, pedido ao agente, arquivo, tarefa, compromisso e conta nova; conta existente segue editável e aparece no Financeiro; listagens, agenda e sugestão do Estúdio sem arquivados; criar projeto com cliente arquivado (409 `cliente_arquivado`); `devolver`, `tentar`, `decisao` e `aprovar` em projeto arquivado (409), com `aprovar` sem criar tarefa nem trabalho novo; mover compromisso, tarefa e conta para projeto arquivado (409) e editar item que já está nele (200); `GET /api/agenda` (prazos) sem arquivados (o Painel lê a mesma lista `GET /api/projetos`, coberta em arquivar e restaurar, que também confere `cliente.arquivadoEm`); concorrência entre arquivar e pedir trabalho, com duas threads.
- **Unidade (frontend):** `etapaAnterior`.
- **Tela (Playwright):** fluxos de US1 a US4 com o servidor falso do projeto, nos dois tamanhos (computador e 390 px), recusas com a mensagem do motivo, confirmação com cancelar, sem rolagem horizontal; prints em `screenshots/`.
