# Tasks: 032 - Instagram com números informados à mão

Feitas na `feat/032-instagram-com-numeros-informados-a-mao`, criada a partir da `spec/032-instagram-com-numeros-informados-a-mao` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [x] T001 [US1, US2] **Semanas no servidor**: migration das quatro tabelas, `GET /api/instagram` e `PUT /api/instagram/semanas/{inicio}`; `InstagramTest` cobre vazio, soma, diferença de seguidores, upsert, limites, semana inválida, `/api/instagram/**` só para o titular na `SegurancaConfig`, 403 para a equipe e virada de dia à meia-noite (`Hoje.de`); `./mvnw verify` passa
- [x] T002 [US3, US4] **Publicações, roteiros e tarefa no servidor**: rotas de publicação, roteiro, apagar e `.../tarefa`; `InstagramTest` cobre validações, top três, uma tarefa só, próxima sexta, vínculo solto ao apagar a tarefa, roteiro apagado mantendo a tarefa, 404 para outro escritório e 403 para a equipe em todas as rotas, inclusive `.../tarefa`; `./mvnw verify` passa
- [x] T003 [US1] **Regras puras**: `dadosInstagram.ts` com rótulo da semana, altura da barra, texto da diferença e rótulos de formato; testes de unidade passam
- [x] T004 [US1, US4] **Tela de leitura**: `Instagram.tsx` e estilos como o protótipo, com barras, Conta, "O que mais funcionou", roteiros abertos na tela, "Criar tarefa de gravação" e "Está nas suas tarefas", estado vazio explicativo e erro; `npx tsc -b` verde; testes de C1, C2 e C4 passam
- [x] T005 [US2, US3, US4] **Formulários**: `JanelaInstagram.tsx` com semana, publicação e roteiro com cenas, "Salvo", erros de campo e confirmação de apagar; testes de C3, C5 e C6 passam
- [x] T006 [US5] **Celular**: coluna única, barras sem rolagem lateral e botões ao alcance; teste de C7 no celular passa
- [ ] T007 [US1 a US5] **CI verde e validação ponta a ponta**: `npx tsc -b`, `npm run test` e `./mvnw verify` verdes; `docker compose up --build` conferido no computador e no celular; prints comparados com o protótipo; PR para a `develop` com o check "CI results" verde

## Ordem

T001 a T007, em sequência.
