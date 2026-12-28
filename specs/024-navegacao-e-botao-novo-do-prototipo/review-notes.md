# Review notes: 024 - Navegação e botão Novo do protótipo

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 953a19c

1. solutions.md e spec.md (R7, C9): `Compromisso.tsx` serve para criar e editar; a rota `/agenda/compromissos/novo?dia=` e o botão "Novo compromisso" da `Agenda.tsx` não têm destino definido; `agenda.spec.ts` linha 235 usa essa URL. → Dizer no Solutions e na T006 que o modo de criação e o botão saem, definir o destino da URL e atualizar o teste na mesma task.
2. spec.md e tasks.md: US3.2 (foco/Tab), US4.2 ("Nada pede decisão agora", sem contagem), US4.3/R6 (15 s, volta à aba, depois de salvar) e casos de borda (erro de campo, falha do servidor, projetos não carregados, "Tentar de novo") sem critério nem task. → Acrescentar critérios C10+ e citá-los nas T003, T004 e T005.
3. spec.md (US4.3 e R6): US4.3 diz "ela salvou algo", R6 só atualiza depois de salvar pelo Novo. → Alinhar e tornar testável.
4. grill.md e spec.md (R3): padrões (tarefa com dia hoje, compromisso 09:00, tipo padrão) sem pergunta no Grill. → Adicionar Q7 com a marca "Decidido no modo autônomo, revisar".

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM):
1. Compromisso.tsx só edita; modo de criação, botão da Agenda e rota `/agenda/compromissos/novo` saem (vira "não encontrado"); teste de `agenda.spec.ts` reescrito na T006. Spec R7/C9, Solutions, Plan e T006 atualizados.
2. Criados C10 a C14 (foco/Tab, "Nada pede decisão agora", 15 s/aba/depois de salvar, erros de campo e servidor, projetos e "Tentar de novo"), citados nas T003, T004 e T005.
3. US4.3 e R6 alinhadas: atualiza só ao salvar pelo Novo, mais 15 s e volta à aba; testável em C12.
4. Grill Q7 criada (padrões do Novo: dia hoje, 09:00, Reunião) com a marca "Decidido no modo autônomo, revisar".

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 8bc68dd

Os 4 achados da rodada 1 estão resolvidos; sem achados novos. Conferido no código: parâmetros de Agenda/Financeiro, POST de tarefas e cotações, segurança de /api/cotacoes e /api/contas, `itensPrecisaDeVoce`, última migration V8, `local` ausente em `AgendaController.Corpo` (T001).

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 413bfd8

1. frontend/tests/novo.spec.ts:155 (C3 em /projetos): `servidor()` não mocka `GET /api/clientes` (Projetos.tsx:122); com backend real volta 401 e a página vai a /entrar. → Mockar `**/api/clientes` e rodar novo.spec.ts até 22 de 22.
2. Compromisso.tsx:129 / agenda.spec.ts: campo "Local (opcional)" da edição sem teste. → Teste Playwright que carrega local, troca, limpa e confere o corpo do PUT.

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 1 (commit ff4cef9): `servidor()` em novo.spec.ts agora mocka `**/api/clientes` (novo.spec 22/22); novo teste em agenda.spec.ts cobre o campo "Local (opcional)" (carrega, troca, limpa, corpo do PUT) (agenda.spec 23/23).

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: a2df370

Rodada 1 resolvida.
1. frontend/src/estilo.css:1055 (`.painel-item` na lateral de avisos): o botão de cada pendência fica ora à direita, ora embaixo do texto; lista irregular. → Fixar um só desenho na lateral (ex.: botão sempre embaixo) e refazer os prints `computador-avisos` e `celular-avisos`.

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 2 (commit f835ce8): na lateral de avisos o botão fica sempre embaixo (`.janela-lateral .painel-item { flex-direction: column; align-items: flex-start }`); prints de avisos refeitos; novo.spec 22, cotacoes 21 e painel 13 verdes.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: f61d9a3

Rodada 3 sem achados; rodada 2 resolvida (botão da lateral sempre embaixo, prints refeitos).
