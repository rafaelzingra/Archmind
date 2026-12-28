# Tasks: 001 - Base do projeto

Feitas na `feat/001-base-do-projeto`, criada a partir da `spec/001-base-do-projeto` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [ ] T001 [US2] **Servidor com saúde e banco**: `backend/` com `mvnw`, Flyway V1, `GET /api/saude` e testes de integração com Testcontainers passando em `./mvnw verify` ([Solutions](solutions.md))
- [ ] T002 [US1, US2] **Tela com estado do servidor**: `frontend/` com a página, scripts `lint`, `build`, `test`, `package-lock.json` e teste Playwright passando ([Solutions](solutions.md))
- [ ] T003 [US1] **Tudo sobe com um comando**: `docker-compose.yml`, Dockerfiles, `.env.example`, `.gitignore` e `README.md`; `docker compose up --build` mostra "ok" na tela ([Solutions](solutions.md))
- [ ] T004 [US3] **CI verde com o código novo**: o PR roda backend e frontend e o check "CI results" passa, sem mudar o workflow salvo se algo faltar ([Solutions](solutions.md))

## Ordem

T001 e T002 antes de T003; T004 por último.
