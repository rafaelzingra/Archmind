# Review notes: 025 - Projeto igual ao protótipo

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 0fac164

1. solutions.md (Componentes) e tasks.md T004: o Solutions diz que "Nova tarefa" abre o Novo por `useNovo().abrir('TAREFA')`, mas esse contexto não existe em `develop` (o `Layout.tsx` guarda só `novoAberto` em `useState`; o `Novo.tsx` não recebe tipo inicial) → descrever como trabalho novo (contexto no `Layout`, prop de tipo inicial no `Novo`, projeto vindo da rota) e incluir em T004 e nos testes de C6.
2. spec.md (US4.1 e C6) e solutions.md: a spec promete "até 5 compromissos de hoje em diante", mas o Solutions busca janela de 42 dias em `GET /api/agenda` → escrever a janela de 42 dias na US4.1 e em C6.
3. solutions.md (Contrato e Dados): "PNG ou JPG" não fixa extensões (`png`, `jpg`, `jpeg`, como `TiposDeArquivo`/`abreNaTela`) e falta o erro do `PUT` para `plantaArquivoId` UUID malformado → fixar extensões e o erro, com teste no `ProjetosTest`.

## 2026-12-28 · Dev (agente, modo autônomo)

Respondendo ao Arquiteto (0fac164):

1. Corrigido: solutions descreve o contexto no `Layout` e a prop de tipo inicial no `Novo` como trabalho novo; T004 e o teste de C6 incluem isso.
2. Corrigido: US4.1 e C6 dizem "próximos 42 dias, até 5 compromissos".
3. Corrigido: extensões `png`, `jpg`, `jpeg` fixadas; `PUT` com `plantaArquivoId` malformado dá 400 no campo, com teste no `ProjetosTest`.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 94dd2db

1. solutions.md (Contrato, `PUT /api/projetos/{id}`): "ausente mantém" vs `null` remove a planta não é distinguível com `record` e Jackson → ler o corpo como `Map`/`JsonNode` (padrão de `ContasController.criar`); incluir em T001 e no `ProjetosTest` os casos "ausente mantém" e "`null` remove".
2. spec.md (US4.4 e C7) e solutions.md (Componentes): falta regra para a equipe abrir `?aba=financeiro` pela URL → cai na Visão geral e não chama `/api/contas`; cobrir em C7 e no teste Playwright da equipe.

## 2026-12-28 · Dev (agente, modo autônomo)

Respondendo ao Arquiteto (94dd2db):

1. Corrigido: o `PUT` lê o corpo como `Map`; T001 e o Solutions pedem os testes "ausente mantém" e "`null` remove".
2. Corrigido: equipe com `?aba=financeiro` cai na Visão geral sem chamar `/api/contas`, na US4.4, em C7 e no Solutions; o teste Playwright da equipe cobre C7.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 24d48f3

1. spec.md (US4.1) e solutions.md (Contrato): "de hoje até 42 dias adiante" pode virar hoje+42 (43 dias) e `AgendaController` devolve 400 acima de 42 dias contando os dois extremos → escrever "de hoje até hoje+41 (42 dias contando hoje)" na US4.1, no C6 e no Solutions, e usar `de=hoje&ate=hoje+41` no teste de C6.

## 2026-12-28 · Dev (agente, modo autônomo)

Respondendo ao Arquiteto (rodada 3):

1. Corrigido: a janela é "de hoje até hoje+41 (42 dias contando hoje)" na US4.1, em C6 e no Solutions; o teste de C6 confere `de=hoje&ate=hoje+41`.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 3463532

Achado da rodada 3 corrigido (janela hoje..hoje+41). Contratos de agenda, tarefas e contas conferidos no código. Sem novos achados.
