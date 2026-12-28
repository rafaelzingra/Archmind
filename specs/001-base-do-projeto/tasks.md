# Tasks: 001 - Base do projeto

Feitas na `feat/001-base-do-projeto`, criada a partir da `spec/001-base-do-projeto` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [x] T001 [US2] **Servidor com saúde e banco**: `backend/` com `mvnw`, Flyway V1, `GET /api/saude` e porta e banco por variáveis (`SERVER_PORT`, `DB_URL`), `versao_base` com uma linha afirmada no teste, teste de 503 com `DataSource` falho, e classe base que falha com "Docker não está ligado" sem Docker; teste unitário de `verificarDocker(false)` afirmando a mensagem; Spotless configurado, `./mvnw -B -q spotless:apply` roda sem erro e `verify` passa ([Solutions](solutions.md))
- [x] T002 [US1, US2] **Tela com estado do servidor**: `frontend/` com a página, scripts `lint`, `build`, `test`, `package-lock.json` e teste Playwright com `webServer` do Vite e `page.route` (sem compose) passando em `npm run test`, com a execução local registrada como evidência no PR; proxy do Vite lendo `API_URL` ([Solutions](solutions.md))
- [ ] T003 [US1] **Tudo sobe com um comando**: `docker-compose.yml`, Dockerfiles, `.env.example`, `.gitignore` e `README.md` com no máximo 10 linhas; portas por variáveis com padrão, `API_URL=http://backend:<porta>` no serviço da tela, MinIO só com healthcheck, healthcheck no banco, `depends_on: service_healthy` e `restart: on-failure` no servidor; `docker compose up --build` mostra "ok" na tela ([Solutions](solutions.md))
- [ ] T004 [US3] **CI verde com o código novo**: o PR para a `develop` roda o servidor e, na tela, lint, build e audit, e o check "CI results" passa (o Playwright roda só no PR para a `main`), sem mudar o workflow salvo se algo faltar ([Solutions](solutions.md))

## Ordem

T001 e T002 antes de T003; T004 por último.
