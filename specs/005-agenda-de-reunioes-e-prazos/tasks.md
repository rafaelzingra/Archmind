# Tasks: 005 - Agenda de reuniões e prazos

Feitas na `feat/005-agenda-de-reunioes-e-prazos`, criada a partir da `spec/005-agenda-de-reunioes-e-prazos` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [x] T001 [US1, US2, US3, US4] **Agenda no servidor**: migration `V5__agenda.sql` (ou o próximo número livre), endpoints de compromisso, `GET /api/agenda` com os prazos dos projetos e `PATCH` do dia, tudo filtrado pelo escritório da sessão; testes de C1 a C4 passam em `./mvnw verify`, junto com a suíte anterior
- [x] T002 [US1] **Semana na tela**: `/agenda` troca o "Em breve" pela semana (segunda a domingo, anterior, próxima, hoje, dia atual destacado, "Nada marcado", dias empilhados no celular) com compromissos e prazos que abrem o projeto; `App.tsx` registra `/agenda` para `Agenda` fora do laço de `AREAS` e a rota `/agenda/compromissos/:id` no `Layout`; testes Playwright passam em `npm run test`
- [x] T003 [US2, US4] **Criar, editar e excluir compromisso**: formulário com tipo, dia, horários e projeto opcional, erros de campo, página do compromisso com campo de data para mudar o dia, exclusão com confirmação e "Compromisso não encontrado"; testes Playwright passam
- [x] T004 [US3] **Arrastar para outro dia**: cartões arrastáveis no computador, horário mantido, cartão volta ao dia de origem se o servidor falhar; testes Playwright passam; prints da Agenda e do compromisso aberto em `screenshots/` (computador e celular), feitos fora da suíte por script temporário apagado depois e comparados com o protótipo
- [ ] T005 [US1 a US4] **CI verde e validação ponta a ponta**: `docker compose up --build` permite criar compromissos, ver prazos, arrastar e mudar o dia; PR para a `develop` com o check "CI results" verde

## Ordem

T001 primeiro; T002, T003 e T004 em sequência (cada uma usa a tela da anterior); T005 por último.
