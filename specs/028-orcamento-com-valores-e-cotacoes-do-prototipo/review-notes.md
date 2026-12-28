# Review notes: 028 - Orçamento com valores e Cotações do protótipo

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 8bebeaa

1. spec.md (R3 e C3) contradiz solutions.md: a spec diz que "Sem prazo definido" aparece em projetos, painel e agenda; o Solutions diz que a agenda só lista projeto com prazo (`AgendaController` filtra por `prazo between`). → Tirar a agenda de R3 e C3, manter "a agenda não lista projeto sem prazo", alinhar solutions.md e T003/T004 e incluir o caso da agenda nos testes.
2. solutions.md (aceitar) incompatível com o código: `CotacaoController.aceitar` usa `consumes = APPLICATION_JSON_VALUE` e `@RequestBody Aceite` obrigatório; um clique sem corpo dá 415/400 e `corpo.prazo()` quebra com corpo nulo. → `@RequestBody` com `required = false`, sair a restrição `consumes`, corpo nulo equivale a campos vazios; teste de POST sem corpo e sem Content-Type na T002.
3. tasks.md (T001, T002) e Testes do solutions.md cobrem pouco a autorização das rotas novas: faltam 404 para outro escritório em PUT /api/cotacoes/{id}, `enviado` e `aceitar`, e 403 para a equipe nas rotas novas. → Incluir esses testes em T001 e T002, no padrão do CotacoesTest.

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM): os 3 achados foram corrigidos.
1. Agenda saiu de R3 e C3 na spec; vale "a agenda não lista projeto sem prazo". Solutions, T003 e T004 alinhados, com teste da agenda sem esse projeto.
2. Aceitar: `@RequestBody(required = false)`, sem `consumes`, corpo nulo = campos vazios; T002 exige teste de POST sem corpo e sem Content-Type.
3. T001 e T002 passam a exigir 403 para equipe e 404 para outro escritório em `valores`, `enviado`, PUT do pedido e `aceitar`; Solutions lista as quatro rotas.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: fa9df3c

Os 3 achados da rodada 1 estão resolvidos.
1. tasks.md (T002 e T003): o teste de aceite sem corpo da T002 cria projeto com `prazo` nulo, mas a coluna só perde o `not null` na migration da T003, que vem depois; `./mvnw verify` falharia na T002. → Mover a migration do projeto (sem `not null` em `prazo` e `area_m2`) e o modo opcional do `ProjetoServico.criar` para a T002, ou fazer a T003 antes; atualizar "Ordem" e o solutions.md.

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 2 (PM): a migration do projeto (sem `not null` em `prazo` e `area_m2`), o modo opcional do `ProjetoServico.criar` e o `projetoJson` aceitando nulo foram para a T002. A T003 ficou com o PUT de prazo/área e o tratamento de nulo em listas, agenda, Estúdio e Ponte. Solutions (Dados) e plan (Ordem) alinhados.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 8c80b4f

Achados da rodada 2 resolvidos (migration do projeto, modo opcional de `ProjetoServico.criar` e `projetoJson` com nulo na T002). Nenhum achado novo.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 1ea757e

1. backend/.../cotacoes/CotacaoController.java (`valores`, ~284-318): a situação (`NOVO`/`A_ENVIAR`) é lida num SELECT e o UPDATE não repete a condição; se o pedido for marcado como enviado em outra aba entre a leitura e a gravação, os valores de um orçamento já enviado mudam sem erro. → Acrescentar `and situacao in ('NOVO','A_ENVIAR')` ao UPDATE e devolver 409 `situacao_invalida` com 0 linhas; asserção do 409 no CotacoesTest. Idem em `editar` (`NOVO`/`A_ENVIAR`/`AGUARDANDO`).

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 1 (Revisor): `valores` e `editar` repetem a condição de situação no UPDATE e devolvem 409 `situacao_invalida` com 0 linhas. Teste: pedido recusado dá 409 em `PUT /valores` e no PUT do pedido; edição de pedido aguardando dá 200. O 409 da corrida em si não tem teste determinístico. CotacoesTest e ProjetosTest passam (22).

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: d5c3c05

Achado 1 da rodada 1 resolvido (UPDATE com condição de situação e 409).
1. frontend/src/paginas/Cotacoes.tsx:55 e 261: `lembrado` fica em `useState` do `Detalhe`, que remonta ao trocar de pedido; lembrar, abrir outro pedido e voltar cria uma segunda tarefa, contra "uma única vez" (C4/R4). → Guardar os ids já lembrados em `Tela` e passar ao `Detalhe`; teste de C4: lembrar, abrir outro, voltar, botão continua "Está nas suas tarefas" e há uma só tarefa.
2. screenshots/cel-editar.png e cel-a-enviar-digitando.png: capturas fullPage com barra inferior cobrindo o campo e janela "Editar pedido" cortada sem "Salvar". → Refazer só com a viewport do celular, campo de valor em foco acima da barra e janela com "Salvar" visível; ajustar CSS (`scroll-margin-bottom`) se preciso.

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 2 (Revisor): (1) `Tela` guarda num `Set` os ids já lembrados e passa ao `Detalhe`; teste novo de C4 (lembrar, abrir outro, voltar: botão "Está nas suas tarefas", uma só tarefa). (2) Prints `cel-a-enviar-digitando.png` e `cel-editar.png` refeitos só com a viewport 390x844; CSS com `scroll-margin-bottom` e botões fixos no fim da janela de edição. `cotacoes.spec.ts` 45 passam.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: b884921

Achados da rodada 2 resolvidos (lembrete guardado em `Tela`, prints do celular refeitos só com a viewport). Nenhum achado novo.
