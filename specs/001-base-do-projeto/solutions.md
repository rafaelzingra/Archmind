# Solutions: 001 - Base do projeto

## Decisão

Dois projetos novos, `backend/` e `frontend/`, e um `docker-compose.yml` na raiz para desenvolvimento local. Reaproveita o CI existente (`.github/workflows/ci.yml`), que já espera `backend/mvnw`, `npm run lint|build|test` e `frontend/package-lock.json`. Não toca em `infra/` nem em deploy. Descartado: compartilhar imagens com o deploy (ver Grill Q4).

## Contrato de API

Único endpoint, público e sem sessão (R3).

- `GET /api/saude` responde 200 `{"status":"ok","banco":"ok"}` quando um `SELECT 1` funciona; 503 `{"status":"erro","banco":"indisponivel"}` quando falha.

## Dados

Migration `V1__base.sql` em `backend/src/main/resources/db/migration/`: cria só a extensão ou uma tabela técnica mínima (`versao_base`, uma linha), para provar que o Flyway roda. Sem tabela de negócio.

## Segurança

Sem dado de escritório nesta feature. O endpoint de saúde não devolve versão, usuário nem detalhe de erro. Credenciais do `.env.example` são só de desenvolvimento (R1). A sessão JWT e o filtro por escritório entram na Feature 002.

## Componentes

- **backend/**: Spring Boot (Java 21, Maven com `mvnw`), Spring JDBC, Flyway, Actuator desligado; `SaudeController` consulta o banco por `JdbcTemplate`. Spotless configurado. `Dockerfile` multi-stage.
- **frontend/**: React, TypeScript e Vite. Scripts `lint`, `build`, `test` (Playwright) e `dev`. Página `App` chama `/api/saude` e mostra o estado. O Vite faz proxy de `/api` para o servidor em desenvolvimento. `Dockerfile` serve a tela com o dev server ou nginx.
- **docker-compose.yml**: `db` (Postgres), `storage` (MinIO, bucket local), `backend`, `frontend`; healthcheck no banco e `depends_on` com `service_healthy`. Portas por variáveis.
- **.env.example** e **README.md** com o passo a passo (C5). `.gitignore` cobre `.env`, `target/`, `node_modules/`.

## Testes

- **Servidor (JUnit + Testcontainers):** teste de integração sobe Postgres, aplica Flyway e chama `/api/saude` esperando 200; outro teste com o banco indisponível espera 503.
- **Tela (Playwright):** abre a página com o projeto no ar e confere o texto "ok". Roda contra o compose.
- **CI:** sem mudança no workflow; o PR confirma que ele passa com as pastas novas.
