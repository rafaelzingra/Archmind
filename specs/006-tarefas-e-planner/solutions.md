# Solutions: 006 - Tarefas e planner

## Decisão

Mesmo desenho da 002 e da 003: Spring JDBC no servidor, React Router na tela, sessão por cookie. Lista e planner são duas visões de uma única chamada e de uma única tabela (R2). Enquadra-se em `docs/arquitetura.md`; não precisa de ADR.

## Dados

Migration `V5__tarefas.sql` (próximo número livre):

- `tarefa(id uuid pk, escritorio_id fk, projeto_id fk null, titulo text, dia date null, concluida_em timestamptz null, criado_em)`. Concluída = `concluida_em` preenchida.
- Índice em `tarefa(escritorio_id, dia)`.

## Contrato de API

Todas exigem sessão (401 sem ela), sem restrição de papel. O `escritorio_id` vem da sessão (R1 da spec). Erros no formato da 002 (`{"erro":...}`; 400 com `campos`).

| Método e caminho | Corpo e resposta |
|---|---|
| `GET /api/tarefas` | 200 `[Tarefa]` ordenado por `dia` (sem dia por último), depois `criado_em` |
| `POST /api/tarefas` | `{titulo, projetoId?, dia?}` → 201 `Tarefa` aberta; 400 se título vazio ou longo, `dia` inválido ou `projetoId` mal formado; 404 `projeto_invalido` se o projeto não for do escritório |
| `PATCH /api/tarefas/{id}` | `{dia?, concluida?}`: só os campos presentes mudam; `dia: null` tira o dia; `concluida: true/false` conclui ou reabre → 200 `Tarefa`; 400 se vier vazio, `dia` inválido ou `concluida` não booleano; 404 `tarefa_nao_encontrada` |
| `DELETE /api/tarefas/{id}` | 204; 404 `tarefa_nao_encontrada` |

`Tarefa` = `{id, titulo, dia, concluida, projeto}` com `projeto` = `{id, nome}` ou `null`, e `dia` em ISO (`2026-12-28`) ou `null`.

## Regras de implementação

- **Validação:** título até 200 caracteres após `trim`, não vazio; `dia` data ISO; texto gravado e devolvido como dado, nunca interpretado.
- **Concluir é idempotente:** concluir tarefa já concluída mantém o `concluida_em` original; reabrir tarefa aberta não muda nada.
- `{id}` que não seja UUID, tarefa inexistente ou de outro escritório devolvem o mesmo 404 `tarefa_nao_encontrada`. Projeto de outro escritório em `POST` devolve 404 igual ao inexistente.
- Toda consulta e todo `update`/`delete` leva `escritorio_id` da sessão na cláusula `where`.

## Componentes

- **backend/**: pacote `com.archmind.tarefas` (controller e repositório com `JdbcTemplate`), usando o usuário logado da 002; o vínculo com projeto consulta só `projeto(id, escritorio_id)`. Sem dependência nova.
- **frontend/**: tela `Tarefas` na rota `/tarefas` (troca o "Em breve"; `areas.ts` não muda), no estilo do protótipo. Uma chamada a `GET /api/tarefas` alimenta as duas visões, que ficam em `?visao=lista|planner` e semana em `?semana=AAAA-MM-DD` (a segunda-feira). Hoje, início da semana e agrupamento (Atrasadas, Hoje, Resto da semana, Mais adiante, Sem dia, Concluídas) são calculados no navegador com datas locais, sem conversão por UTC. Concluir e mover atualizam o estado local com a resposta do `PATCH`; em 404 a tela recarrega a lista e mostra "Tarefa não encontrada". O formulário "Novo" carrega os projetos de `GET /api/projetos` (003).

## Testes

- **Servidor (JUnit + Testcontainers, na base da 003):** criar com e sem projeto e dia, listar na ordem, concluir e reabrir (idempotência), mover e tirar o dia, excluir (C1, C2); 401 sem sessão, e dois escritórios: o outro não vê, não altera, não exclui e não usa projeto alheio (C3); validações (título vazio e de 201 caracteres, dia inválido, `PATCH` vazio, `projetoId` mal formado); `{id}` não-UUID dá 404.
- **Tela (Playwright, `page.route`):** lista vazia e com grupos (relógio do navegador fixo), adicionar pelo campo e pelo "Novo", concluir, mover pelo planner e ver na lista, navegar semanas, excluir, erro de campo, 404 ao concluir, nos tamanhos de computador e celular (C1, C2). Os prints de `screenshots/` saem de script temporário, apagado depois.
