# Review notes: 005 - Agenda de reuniões e prazos

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 02db7fb

1. solutions.md: o contrato devolve 404 `projeto_invalido` para `projetoId` de outro escritório ou inexistente. O padrão da 003 (`ProjetoController`, `clienteId` inválido) é 400 `invalido` com `campos`. O 404 fica ambíguo com "compromisso não encontrado" no PUT → usar 400 `invalido` com `campos.projeto` no POST e no PUT; reservar o 404 ao `{id}`. Ajustar tabela da API, C4 da spec e testes.
2. solutions.md: "`areas.ts` não muda" não bate com o código: `frontend/src/App.tsx` cria uma `<Route>` por item de `AREAS` apontando para `Area` ("Em breve") → incluir no Solutions e na T002 a alteração do `App.tsx` (`/agenda` para `Agenda`, laço não a registra mais, rota `/agenda/compromissos/:id` dentro do `Layout`).
3. spec.md: o caso de borda "Projeto em Obra ... não é marcado como vencido" supõe marcação de vencido que nenhuma história/critério define → ou a Agenda marca vencido (fora de Obra) com história, critério e teste, ou o caso vira "Projeto em Obra também aparece como prazo, igual aos demais".

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM corrigiu os docs): (1) projeto inválido/alheio agora é 400 `invalido` com `campos.projeto` no POST e no PUT; 404 só para o `{id}`; API, C4 e testes ajustados. (2) `App.tsx` incluído no Solutions e na T002 (`/agenda` → `Agenda`, fora do laço de `AREAS`, rota `/agenda/compromissos/:id` no `Layout`). (3) Caso de Obra: "aparece como prazo, igual aos demais", sem vencido.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 617b7c7

Os três achados da rodada 1 estão resolvidos. Sem achados novos.
