# Tasks: 025 - Projeto igual ao protótipo

Feitas na `feat/025-projeto-igual-ao-prototipo`, criada a partir da `spec/025-projeto-igual-ao-prototipo` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [x] T001 [US1, US2, US3] **Dados do projeto no servidor**: migration, campos novos no `Projeto`, `POST` com os opcionais, `PUT /api/projetos/{id}` (corpo lido como `Map`, para distinguir campo ausente de `null`) e `planta` na leitura; testes de "ausente mantém" e "`null` remove"; testes de `ProjetosTest` (C2, C4, C5 e C10, parte do servidor) passam
- [x] T002 [US1, US2] **Lista e cabeçalho**: `Planta.tsx` (imagem ou desenho simples), cartões em `Projetos.tsx`, "Novo projeto" com tipo, local e marco, cabeçalho e faixa de etapas em `Projeto.tsx`, "Editar dados"; testes de C1, C2, C3, C4 e C11 passam
- [ ] T003 [US3, US4] **Planta e arquivos**: "Usar como planta" e "Remover planta" na aba Arquivos; janela de "Abrir" com nome, versão, prévia e "Baixar"; testes de C5 e C8 passam
- [ ] T004 [US4] **Abas do projeto**: Visão geral (tarefas que concluem ali, próximos compromissos, "Nova tarefa" pelo `Novo`, com contexto no `Layout` e prop de tipo inicial no `Novo`, que ainda não existem), aba Financeiro só do titular, `?aba=resumo` aceito, erro por seção; testes de C6, C7 e C9 passam
- [ ] T005 [US1 a US4] **CI verde e validação ponta a ponta**: `npx tsc -b`, `npm run test` e `./mvnw verify` verdes; `docker compose up --build` conferido com titular e equipe, no computador e no celular; prints comparados com o protótipo; PR para a `develop` com o check "CI results" verde

## Ordem

T001 primeiro. T002 e T003 depois dela, nessa ordem. T004 depois de T003. T005 por último.
