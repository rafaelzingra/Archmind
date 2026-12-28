# Solutions: 005 - Agenda de reuniões e prazos

## Decisão

Mesmo desenho da 002 e da 003: Spring JDBC no servidor, React Router na tela, sessão por cookie. Arrastar usa o drag and drop nativo do navegador, sem biblioteca nova. Enquadra-se em `docs/arquitetura.md`; não precisa de ADR.

## Dados

Migration `V4__agenda.sql` (se a 004 já tiver entrado, o próximo número livre):

- `compromisso(id uuid pk, escritorio_id fk, projeto_id fk null, titulo, tipo, dia date, inicio time, fim time, criado_em)`. `tipo` com check em `REUNIAO`, `VISITA`; `check (fim > inicio)`.
- Índice em `compromisso(escritorio_id, dia)`. Excluir não apaga projeto; `projeto_id` não cascateia.

Prazos não têm tabela: vêm de `projeto.prazo` (003).

## Contrato de API

Todas exigem sessão (401 sem ela), sem restrição de papel. O `escritorio_id` vem da sessão (R1 da spec). Erros no formato da 002 (`{"erro":...}`; 400 com `campos`).

| Método e caminho | Corpo e resposta |
|---|---|
| `GET /api/agenda?de=AAAA-MM-DD&ate=AAAA-MM-DD` | 200 `{compromissos:[Compromisso], prazos:[{projetoId,projetoNome,etapa,dia}]}`. Compromissos ordenados por `dia`, `inicio`; prazos por `dia`, nome. Intervalo inclusivo, máximo 42 dias; 400 se faltar, estiver mal formado, `ate` < `de` ou passar do máximo |
| `POST /api/compromissos` | `{titulo,tipo,dia,inicio,fim,projetoId?}` → 201 `Compromisso`; 400 se inválido ou `projetoId` mal formado; 400 `invalido` com `campos.projeto` se o projeto não existir ou não for do escritório (padrão do `clienteId` da 003) |
| `GET /api/compromissos/{id}` | 200 `Compromisso`; 404 `compromisso_nao_encontrado` |
| `PUT /api/compromissos/{id}` | mesmo corpo do POST → 200 `Compromisso`; 400 como no POST (inclui `campos.projeto`); 404 só para o `{id}` |
| `PATCH /api/compromissos/{id}/dia` | `{dia}` → 200 `Compromisso` com `inicio` e `fim` inalterados; 400 se `dia` inválido; 404 |
| `DELETE /api/compromissos/{id}` | 204; 404 |

`Compromisso` = `{id,titulo,tipo,dia,inicio,fim,projeto:{id,nome}|null}`. `dia` em ISO `AAAA-MM-DD`; `inicio` e `fim` em `HH:mm`.

## Regras de implementação

- **Escritório:** toda consulta e todo `update`/`delete` leva `escritorio_id` da sessão na cláusula; o prazo é lido de `projeto` com o mesmo filtro. `{id}` que não seja UUID devolve 404, igual ao inexistente, e compromisso de outro escritório também. Projeto alheio ou inexistente no corpo é 400 `campos.projeto`, nunca 404.
- **Mudar o dia:** o `PATCH` altera só a coluna `dia` (R3 da spec); nenhum cálculo de hora ou fuso.
- **Validação:** título até 120 caracteres após `trim` e não vazio; `tipo` um dos dois códigos; `fim` > `inicio`; texto gravado e devolvido como dado, nunca interpretado.

## Componentes

- **backend/**: pacote `com.archmind.agenda` (controller e repositório com `JdbcTemplate`), usando o usuário logado da 002. Sem dependência nova.
- **frontend/**: tela `Agenda` na rota `/agenda`, no estilo do protótipo (`areas.ts` não muda). Em `App.tsx`, `/agenda` passa a apontar para `Agenda` e deixa de ser registrada pelo laço de `AREAS` (que segue gerando as demais rotas "Em breve"); a rota `/agenda/compromissos/:id` entra dentro do `Layout`. Calcula a segunda-feira da semana e chama `GET /api/agenda` com `de` e `ate` da semana. Formulário de compromisso em painel ou página `/agenda/compromissos/:id` (criar e editar, com seletor de projetos de `GET /api/projetos` e campo de data para mudar o dia). No computador, os cartões de compromisso são `draggable` e cada coluna de dia recebe o `drop`, que chama o `PATCH`; a tela só move o cartão depois do 200 (ou o devolve no erro). No celular, dias empilhados sem arrastar. Prazo é um cartão com rótulo "Prazo" que leva a `/projetos/:id`. Rótulos de tipo em português num único arquivo da tela.

## Testes

- **Servidor (JUnit + Testcontainers, na base da 003):** criar, listar por intervalo, ordem e limites do intervalo, editar, excluir (C1); `PATCH` do dia mantém `inicio` e `fim` (C2); prazos de projetos no intervalo, inclusive em Obra (C3); 401 sem sessão e dois escritórios: o outro não vê, não abre, não altera, não exclui, não liga projeto alheio (400 `campos.projeto`) nem vê prazo alheio (C4); `fim` <= `inicio`, título vazio ou com 121 caracteres, tipo inválido, `{id}` não-UUID.
- **Tela (Playwright, `page.route`):** semana vazia e com itens, navegar semanas, criar com e sem projeto, erro de campo, arrastar para outro dia com horário mantido, falha ao soltar devolve o cartão, mudar o dia pelo campo de data, prazo que abre o projeto, nos tamanhos de computador e celular (C1 a C3). Os prints de `screenshots/` saem de script temporário, apagado depois.
