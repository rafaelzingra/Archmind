# Solutions: 001 - Base do projeto

## Decisão

Dois projetos novos, `backend/` e `frontend/`, e um `docker-compose.yml` na raiz para desenvolvimento local. Reaproveita o CI existente (`.github/workflows/ci.yml`), que já espera `backend/mvnw`, `npm run lint|build|test` e `frontend/package-lock.json`. Não toca em `infra/` nem em deploy. Descartado: compartilhar imagens com o deploy (ver Grill Q4).

## Contrato de API

Único endpoint, público e sem sessão (R3).

- `GET /api/saude` responde 200 `{"status":"ok","banco":"ok"}` quando um `SELECT 1` funciona; 503 `{"status":"erro","banco":"indisponivel"}` quando falha.

## Dados

Migration `V1__base.sql` em `backend/src/main/resources/db/migration/` cria a tabela `versao_base` (`versao integer not null`) e insere uma linha com `versao = 1`. O teste de integração afirma que a tabela existe com exatamente essa linha, provando que o Flyway rodou. Sem tabela de negócio.

## Segurança

Sem dado de escritório nesta feature. O endpoint de saúde não devolve versão, usuário nem detalhe de erro. Credenciais do `.env.example` são só de desenvolvimento (R1). A sessão JWT e o filtro por escritório entram na Feature 002.

## Componentes

- **backend/**: Spring Boot (Java 21, Maven com `mvnw`), Spring JDBC, Flyway, Actuator desligado; `SaudeController` consulta o banco por `JdbcTemplate`. Spotless configurado. `Dockerfile` multi-stage. A porta (`SERVER_PORT`) e a conexão com o banco (`DB_URL`, `DB_USER`, `DB_PASSWORD`) vêm de variáveis com padrão local.
- **frontend/**: React, TypeScript e Vite. Scripts `lint`, `build`, `test` (Playwright) e `dev`. Página `App` chama `/api/saude` e mostra o estado. O Vite faz proxy de `/api` para `API_URL` (padrão `http://localhost:<SERVER_PORT>`; o compose define `http://backend:<porta>`, pois `localhost` dentro do container não alcança o servidor). `Dockerfile` roda só o Vite dev server (sem nginx). O Playwright usa `webServer` para subir o Vite e `page.route` para simular `/api/saude`.
- **docker-compose.yml**: `db` (Postgres), `storage` (MinIO, só sobe, com healthcheck; sem bucket nem uso nesta feature), `backend`, `frontend`; healthcheck no banco e `depends_on` com `service_healthy`. Portas por variáveis.
- **.env.example** e **README.md** com o passo a passo (C5). `.gitignore` cobre `.env`, `target/`, `node_modules/`.

## Testes

- **Servidor (JUnit + Testcontainers):** teste de integração sobe Postgres, aplica Flyway e chama `/api/saude` esperando 200; o teste de 503 usa um `DataSource` falho (sem parar container) no `SaudeController`. A decisão fica num método `verificarDocker(boolean disponivel)` da classe base dos testes, que lança erro com "Docker não está ligado" se `false`; a classe base o chama com `DockerClientFactory.instance().isDockerAvailable()`. Um teste unitário injeta `false` e afirma a mensagem (borda sem Docker). Espera do banco: healthcheck e `depends_on: service_healthy` no compose, mais `restart: on-failure` no servidor.
- **Tela (Playwright):** `webServer` sobe o Vite, `page.route` responde `/api/saude` com 200 e depois com 503, e o teste confere "ok" e "servidor indisponível". Não usa o compose.
- **CI:** sem mudança no workflow; o PR confirma que ele passa com as pastas novas.
