# Tasks: 006 - Tarefas e planner

Feitas na `feat/006-tarefas-e-planner`, criada a partir da `spec/006-tarefas-e-planner` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [ ] T001 [US1, US2, US3, US4] **Tarefas no servidor**: `V4__tarefas.sql`, `GET/POST/PATCH/DELETE /api/tarefas`, tudo filtrado pelo escritório da sessão; testes de C1, C2 e C3 passam em `./mvnw verify`, junto com a suíte anterior
- [ ] T002 [US1, US2, US4] **Lista de tarefas na tela**: troca o "Em breve" de `/tarefas` pela visão "Lista" (contagem, grupos, vazio, concluir, excluir) e pelo adicionar rápido e o formulário "Novo"; testes Playwright passam em `npm run test`
- [ ] T003 [US3] **Planner da semana**: visão "Planner da semana" com sete dias e "Sem dia", troca de dia pelo seletor, navegação de semanas e dia de hoje destacado, mostrando as mesmas tarefas da lista; testes Playwright passam; prints da lista e do planner em `screenshots/` (computador e celular), feitos fora da suíte por script temporário apagado depois e comparados com o protótipo
- [ ] T004 [US1 a US4] **CI verde e validação ponta a ponta**: `docker compose up --build` permite criar tarefas, movê-las no planner e vê-las na lista; PR para a `develop` com o check "CI results" verde

## Ordem

T001, depois T002 e T003 em sequência (o planner usa o estado e os componentes da lista); T004 por último.
