# Tasks: 020 - Corrigir cadastros

Feitas na `feat/020-corrigir-cadastros`, criada a partir da `spec/020-corrigir-cadastros` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na [spec](spec.md) e o desenho no [Solutions](solutions.md).

- [x] T001 [US1, US3] **Cadastro de cliente corrigível no servidor**: migration das duas colunas, `cliente_arquivado` ao criar projeto, `GET` com filtro de arquivados e `projetosAtivos`, `PUT`, `arquivar` e `restaurar` de cliente com as recusas; testes de integração passando ([Solutions](solutions.md))
- [ ] T002 [US2, US4] **Projeto arquivável e com volta de etapa no servidor**: `arquivar` (recusa com agente), `restaurar` (traz o cliente), `voltar`, `nome` no `PUT`, `arquivadoEm` e filtro nas listagens, agenda e sugestão do Estúdio; testes de integração passando ([Solutions](solutions.md))
- [ ] T003 [US2] **Projeto arquivado é só leitura**: `exigirAtivo` em editar, avançar, voltar, pedido ao agente, `devolver`, `tentar`, `decisao` e `aprovar` do Estúdio (antes de qualquer escrita; `aprovar` não cria tarefa nem trabalho), arquivo, tarefa, compromisso e conta (nova ou movida; item que já está nele segue editável), `for update`/`for share` contra corrida e teste de concorrência; conta existente segue no Financeiro; testes de integração passando ([Solutions](solutions.md))
- [ ] T004 [US1, US2, US4] **Tela do projeto**: "Voltar para <etapa>", "Arquivar" e "Trazer de volta" com confirmação, faixa de arquivado, edição de nome do projeto e dos dados do cliente; prints de computador e celular e teste Playwright ([Solutions](solutions.md))
- [ ] T005 [US2, US3] **Telas de arquivados e de clientes**: links "Arquivados" e "Clientes" em Projetos, lista de projetos arquivados, `/clientes` com editar, arquivar e arquivados, recusas com o motivo; prints de computador e celular e teste Playwright ([Solutions](solutions.md))

## Ordem

T001 antes de T002 (a migration nasce nela); T003 depois de T002; T004 depois de T001 a T003; T005 depois de T001 e T002 (e pode andar junto de T004).
