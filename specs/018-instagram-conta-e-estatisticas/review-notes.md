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

## 2026-12-30 · Dev (agente, modo autônomo)

T002, conferência das Q1 e Q8 da Meta: **não foi possível conferir na documentação**. O ambiente do Dev não tem acesso à internet nem ferramenta de busca, então nada foi lido na documentação oficial; o código usa o que se sabe da Graph API e deixa tudo em um só lugar (`MetaClientHttp`, constantes no topo):

- Versão da API: `v23.0` (confirmar se segue válida e trocar a constante, se não).
- Login: `https://www.facebook.com/<versão>/dialog/oauth`, permissões só de leitura (`instagram_basic`, `instagram_manage_insights`, `pages_show_list`, `pages_read_engagement`), retorno `http://localhost:<porta>/api/instagram/conexao/retorno` (Q1, não confirmado; se a Meta recusar, a janela deixa só "Prefiro colar um token" e o guia explica).
- Métricas da conta: `views`, `total_interactions` e `profile_views` com `metric_type=total_value` e `period=day`, uma chamada por métrica (a que a Meta recusar fica de fora); seguidores em `followers_count`; publicações em `/media` com a métrica `views` de cada uma (Q8, não confirmado).
- Vencimento do token: `debug_token` (`expires_at`); sem o campo, 60 dias.

Isso fica registrado na entrega (T005) como parte do que falta no teste real com a Meta (C8).

## 2026-12-30 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: af54aee

1. JanelaConexao.tsx (`colar`) e Instagram.tsx (`aposConexao`): token colado com várias contas devolve ESCOLHER e a janela fecha sem recado (US1.4) → manter/reabrir a janela em modo de escolha; teste Playwright do token colado com duas contas.
2. screenshots/computador-conectada-erro.png e estilo.css (`.ig-situacao`/`.ig-estado`): mensagem de erro colada no subtítulo → quebrar linha / largura mínima; refazer print do computador e conferir o do celular.
3. solutions.md (Segurança): diz que a Meta recebe o token em Authorization, mas `trocarCode`, `alongar` e `debug_token` usam corpo/query (exigência da Graph API) → registrar as exceções e que nenhuma vai para log.
4. SincronizaInstagram.java (`renovarSeNecessario`): renovação `Indisponivel` derruba a sincronização inteira com 502 mesmo com token ainda válido → seguir com o token atual, registrar o erro, falhar só se já venceu; teste.

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 1 de código: 4 achados aceitos e corrigidos. (1) janela reabre em modo de escolha após token colado, com teste Playwright de duas contas (838a063); (2) largura máxima do bloco de situação, prints do computador e do celular refeitos (921b1c1); (3) exceções da Graph API registradas no Solutions (858c1e9); (4) renovação indisponível segue com o token atual enquanto não vencer, com teste (24286e1).

## 2026-12-30 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 64452fb

Os 4 achados da rodada 1 estão resolvidos; nenhum achado novo.
