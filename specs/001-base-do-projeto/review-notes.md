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
