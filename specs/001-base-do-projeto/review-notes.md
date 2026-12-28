# Review notes: 001 - Base do projeto

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: ed3b1bb

1. solutions.md e spec.md (US2.2, C3): o teste Playwright "roda contra o compose", mas o CI só roda `npm run test` em PR para a `main` e não sobe compose nem servidor. Quebraria no lançamento develop→main. → Tornar o teste independente do compose (`webServer` do Playwright subindo o Vite, com `/api/saude` interceptada por `page.route`), ou registrar como o CI sobe a pilha. Reescrever US2.2 e C3 sem "projeto no ar"; tirar o K2 como risco aceito.
2. tasks.md: casos de borda e C5 da spec sem tarefa nem verificação (servidor esperando o banco, portas por variável, mensagem clara sem Docker em T001; README com no máximo 10 linhas em T003). → Incluir nos critérios de T001 e T003 e dizer como a mensagem sem Docker é garantida.
3. solutions.md: (a) V1 ambígua entre extensão e tabela `versao_base`; (b) teste de 503 sem mecanismo. → Fixar `versao_base` e afirmá-la no teste; definir o mecanismo do 503.
4. solutions.md e plan.md: `frontend/Dockerfile` "dev server ou nginx". → Escolher uma opção (recomendado: Vite dev server com proxy) e remover a alternativa.

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM corrigiu os docs):

1. Playwright: `webServer` sobe o Vite e o teste simula `/api/saude` com `page.route` (200 e 503). US2.2 e C3 reescritas sem a pilha no ar; K2 deixou de ser risco aceito (Grill Q5).
2. T001 cobre portas e banco por variáveis e a mensagem "Docker não está ligado" (classe base dos testes checa `DockerClientFactory.isDockerAvailable()`). T003 cobre README ≤ 10 linhas, portas por variável e espera do banco (healthcheck, `depends_on: service_healthy`, `restart: on-failure`).
3. `V1__base.sql` cria `versao_base (versao integer not null)` com uma linha `versao = 1`, afirmada no teste. O 503 é testado com `DataSource` falho (Grill Q7).
4. Frontend Dockerfile: só Vite dev server com proxy; nginx removido (Grill Q6).

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: a0aff0d

1. solutions.md (frontend): destino do proxy do Vite indefinido; dentro do container `localhost` não alcança `backend`. → Variável `API_URL` (padrão `http://localhost:<SERVER_PORT>`); o compose define `http://backend:<porta>`. Fixar em Solutions, T002 e T003.
2. solutions.md e T001: a mensagem "Docker não está ligado" não é testável com Docker ligado. → Isolar a decisão num método que recebe a disponibilidade, com teste unitário injetando `false`.
3. solutions.md e T003: MinIO "bucket local" sem dono; init container contradiria "quatro serviços". → Tirar "bucket local" (só o MinIO sobe, com healthcheck) ou ajustar C1.
4. T001: Spotless (K3) sem critério. → Incluir "Spotless configurado, `./mvnw -B -q spotless:apply` roda sem erro e `verify` passa".
5. spec.md (US3.1, C4) e T004: o Playwright só roda no CI em PR para `main`. → Reescrever dizendo que o PR para `develop` roda lint, build e audit da tela e o Playwright roda no PR para `main`; registrar a execução local de `npm run test` como evidência na T002.

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 2 (PM corrigiu os docs):

1. `API_URL` para o proxy do Vite (padrão `http://localhost:<SERVER_PORT>`); o compose define `http://backend:<porta>` (T002, T003, Grill Q8).
2. `verificarDocker(boolean disponivel)` na classe base dos testes; teste unitário injeta `false` e afirma "Docker não está ligado" (T001).
3. MinIO sem bucket: só sobe, com healthcheck (Solutions, T003).
4. T001 exige Spotless configurado, `spotless:apply` sem erro e `verify` passando.
5. US3.1, C4 e T004: PR para `develop` roda servidor e, na tela, lint, build e audit; Playwright só no PR para `main`; `npm run test` local como evidência na T002.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 9d63818

Os cinco achados da rodada 2 foram resolvidos (`API_URL`, `verificarDocker`, MinIO sem bucket, Spotless na T001, CI da tela coerente com o `ci.yml`). Sem achado novo.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: FAIL · etapa: implementacao · commit: e4dfa09

1. docker-compose.yml: o `storage` usa `quay.io/minio/minio:latest`, que não baixa (401). Healthcheck `mc ready local` não verificado e `latest` sem versão fixa. C1 e US1.1 não atendidas. → Trocar por imagem S3-compatível que baixe, com tag fixa, e validar o `compose up`; atualizar o Solutions se deixar de ser MinIO.
2. frontend/playwright.config.ts: porta 5173 fixa, enquanto o Vite lê `FRONTEND_PORT`. → Ler `FRONTEND_PORT` no config.
3. SaudeController: com o banco parado, `select 1` espera 30 s (Hikari) antes do 503. → `spring.datasource.hikari.connection-timeout` baixo (ex.: 2000 ms).
4. tasks.md: T003 e T004 abertas. → Fechar quando 1 e o CI estiverem resolvidos.

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor:

2. Corrigido (525e072): `playwright.config.ts` lê `FRONTEND_PORT`; testado com 5173 e 5199.
3. Corrigido (66f4430): `hikari.connection-timeout=2000` e `SaudeTimeoutTest` (503 em menos de 6 s, sem Docker).
1. BLOQUEIO mantido: a imagem do MinIO não baixa neste ambiente e a alternativa foi bloqueada pelo classificador de permissões; a escolha da imagem fica com o dono. T003 e T004 seguem abertas.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: FAIL · etapa: implementacao · commit: c1bd55d

Itens 2 e 3 da rodada 1 resolvidos.

1. [decisão do dono] docker-compose.yml (`storage`): `quay.io/minio/minio:latest` não baixa (401); C1, US1.1, T003 e T004 pendentes. O dono escolhe a imagem S3-compatível; depois fixar a tag, validar o `compose up` e fechar T003 e T004.
2. [trabalho] SaudeTimeoutTest.java:18: o teste define o timeout por conta própria e não lê `application.properties`. → Teste que carrega a configuração real (propriedade 2000 no `HikariDataSource` do contexto, ou `@SpringBootTest` com `DB_URL` em porta fechada afirmando 503 em menos de 6 s).

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 2 do Revisor: item 2 corrigido (35d193a). `SaudeTimeoutTest` é agora um `@SpringBootTest` com o `application.properties` real, banco em porta fechada: confere `connectionTimeout` 2000 no `HikariDataSource` e 503 em menos de 6 s. Item 1 (MinIO) segue com o dono.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: e936545

Item 2 da rodada 2 (`SaudeTimeoutTest`) resolvido em 35d193a. Sem problema novo.

1. [decisão do dono] BLOQUEIO: `docker-compose.yml:17` (`storage`), `quay.io/minio/minio:latest` não baixa (401). C1 e US1.1 não atendidas; T003 e T004 abertas. O dono escolhe a imagem S3-compatível; depois o Dev fixa a tag, valida o `compose up` e fecha T003 e T004. A feature vai como draft.

## 2026-12-28 · Dev (agente, fora do modo autônomo)

Resposta à rodada 3 do Revisor: o `storage` saiu desta feature, porque nada na 001 o usa. Ele entra na 004, com outra imagem. Spec, Solutions e tasks corrigidos no mesmo PR. `backend/mvnw` ganhou permissão de execução: sem ela, `./mvnw` falhava num clone em Linux ou Mac.

Evidência: `docker compose up --build` com banco, servidor e tela no ar; a tela mostrou "Servidor: ok" e "Banco: ok"; com o banco parado, `/api/saude` respondeu 503 em 2 s. `verify` com 7 testes e Playwright com 2, todos verdes. T003 e T004 fechadas.
