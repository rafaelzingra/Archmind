# Tasks: 007 - Cotações, orçamentos e avisos

Feitas na `feat/007-cotacoes-orcamentos-e-avisos`, criada a partir da `spec/007-cotacoes-orcamentos-e-avisos` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [x] T001 [US1, US2, US3] **Cotações no servidor**: migration `V6__cotacoes.sql` (ou o próximo livre), endpoints de `/api/cotacoes` (criar, listar, abrir, prazo, enviado, recusar, aceitar criando cliente e projeto), regra do titular em `SegurancaConfig`; hoje em `America/Sao_Paulo`; ajustar o `RelogioTeste` (fixar instante absoluto e `withZone` que respeite o fuso, sem quebrar a suíte anterior) ou criar um relógio de teste próprio da feature; testes de C1, C2 e C4 passam, com relógio fixo perto da meia-noite UTC (2026-12-29T01:30Z = dia 28) no prazo e na contagem de dias em `./mvnw verify`, junto com a suíte anterior
- [x] T002 [US4] **Avisos e Agenda no servidor**: `GET /api/avisos` e campo `orcamentos` em `GET /api/agenda`; testes de C3 e C4 passam, incluindo "a vencer" e "atrasado" com relógio fixo perto da meia-noite UTC
- [ ] T003 [US1, US2, US3] **Tela Cotações**: `/cotacoes` e `/cotacoes/:id` trocam o "Em breve" (fora do laço de `AREAS` em `App.tsx`), com grupos, detalhe, formulário "Novo", prazo, enviado, aceitar, recusar, erros, 409 e atualização a cada 15 s, com guarda `podeAbrir`; testes Playwright passam, incluindo a equipe abrindo `/cotacoes` e `/cotacoes/:id` por URL e vendo "Você não tem acesso a esta área"
- [ ] T004 [US4] **Sino de avisos e Agenda**: sino e painel no `Layout` só para o titular, link para o pedido, cartão "Orçamento" na Agenda; testes Playwright passam; prints de Cotações e do painel em `screenshots/` (computador e celular), feitos fora da suíte por script temporário apagado depois e comparados com o protótipo
- [ ] T005 [US1 a US4] **CI verde e validação ponta a ponta**: `docker compose up --build` permite registrar, avisar, dar prazo, enviar e aceitar criando o projeto; PR para a `develop` com o check "CI results" verde

## Ordem

T001 e T002 primeiro, nessa ordem; T003 depois; T004 usa a tela da T003; T005 por último.
