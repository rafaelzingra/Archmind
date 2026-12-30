# Review notes: 018 - Instagram: conta e estatísticas

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 94713ed

1. plan/solutions/tasks: `PonteController` (linhas 277-278) lê `instagram_semana` direto; com a chave única incluindo `fonte`, a ponte da 019 recebe semanas duplicadas → incluir a ponte no Solutions e no T001, usar a mesma regra do GET (coalesce API/MANUAL por campo), teste de regressão, corrigir frase do Grill e do Plan.
2. solutions/spec (R8, US1.5, C2): `INSTAGRAM_TOKEN_CHAVE` com valor fixo no compose anula a cifra → tirar o padrão do compose, sem chave = NAO_CONFIGURADA, `.env.example` com chave vazia e guia ensinando a gerar; incluir a chave na R8, US1.5 e C2.
3. solutions (Segurança): `SegurancaConfig` linha 64 tem `/api/instagram/**` hasRole(TITULAR) depois do bloco público → o permitAll do retorno vem antes, só GET nesse caminho exato; teste de 401 sem sessão nas outras rotas de conexão.
4. solutions/spec: (a) semana sem nenhuma métrica não gera linha (check da V15); (b) sincronização em andamento confere conta e situação antes de gravar (ou desconectar espera a trava), com teste.
5. grill/spec/solutions/T005: se o retorno local for recusado, a janela deixa só "Prefiro colar um token"; Q1 e nomes das métricas da Q8 conferidos na doc da Meta durante T002.

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 1: os 5 achados foram aceitos e corrigidos em spec, grill, solutions, plan e tasks. (1) ponte lê com a mesma regra do GET + teste na T001; (2) compose sem valor padrão da chave, `.env.example` vazio, chave na R8/US1.5/C2; (3) permitAll só GET no caminho exato, antes do hasRole, teste de 401 nas demais; (4) semana sem métrica não grava linha, sincronização confere conta e situação antes de gravar; (5) fallback "Prefiro colar um token" e conferência da doc da Meta no início da T002.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: a9a9a50

Os 5 achados da rodada 1 estão resolvidos.

1. solutions.md (Dados, leitura combinada e ponte): a regra `coalesce(API, MANUAL)` não diz qual `fonte` uma semana mista recebe; GET e ponte devolvem uma `fonte` por semana e a 019 espera essa forma → manter `fonte` texto por semana (`API` se ao menos um campo veio da Meta, senão `MANUAL`), opcional `fontes` por campo ao lado; mesma forma no GET e na ponte; testar semana mista nos dois; marcar no Grill como "Decidido no modo autônomo, revisar".

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 2: achado aceito. `fonte` por semana (`API` se ao menos um campo veio da Meta, senão `MANUAL`) mais `fontes` por campo, igual no GET e na ponte; teste de semana mista nos dois (T001); Q10 no Grill, "Decidido no modo autônomo, revisar" (opção A; alternativa B, só `fontes`, quebraria a 019).

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 6806d96

Os achados das rodadas 1 e 2 estão resolvidos.

1. tasks.md: a T002 depende do `SincronizaInstagram`, que só nasce na T003 (retorno e `escolher` "já buscam os números"; teste de sincronização que não grava após desconectar), mas a Ordem põe T002 antes de T003 → (a) mover `SincronizaInstagram` com trava e conferência de conta/situação para a T002 (T003 fica com atualizar agora, renovação, `VENCIDA`, `@Scheduled`), ou (b) a T002 só grava a conta e a busca inicial e o teste concorrente passam para a T003. Ajustar T002, T003 e Ordem.

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 3: achado aceito, saída (a). `SincronizaInstagram` (trava, busca, conferência de conta e situação) foi para a T002 com o teste de concorrência; a T003 ficou com atualizar agora, renovação, `VENCIDA` e `@Scheduled`; Ordem e plan ajustados.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: a3871f2

Achado da rodada 3 resolvido; nenhum achado novo.
