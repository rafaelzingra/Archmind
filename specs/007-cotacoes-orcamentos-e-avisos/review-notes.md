# Review notes: 007 - Cotações, orçamentos e avisos

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 5056290

1. solutions.md (Regras de implementação, "Hoje") e plan.md (Riscos técnicos): o texto cita "hoje" do `Clock` no fuso do escritório "como na 005 e na 003", mas esse fuso não existe. O bean `clock()` em `SegurancaConfig` é UTC e a 005 calcula o "hoje" no navegador (`hojeISO()`). À noite no Brasil o servidor já está no dia seguinte, o que quebra US2.1/Q7 e US4.2. → Escrever critério verificável para "hoje" (ex.: fuso fixo `America/Sao_Paulo` via `clock.withZone`, ou cliente envia o "hoje"), tirar a citação "como na 005 e na 003" e acrescentar teste de relógio fixo perto da meia-noite UTC em C2/C3.
2. solutions.md (Componentes) e tasks.md (T003): a nova tela `Cotacoes` sai do laço de `AREAS` e perderia a guarda de `Area.tsx` (`podeAbrir`). A equipe veria a tela por URL (API devolve 403). → Usar `podeAbrir(area, papel)` ou o mesmo guarda, e cobrir no Playwright da T003 a equipe abrindo `/cotacoes/:id` e vendo "Você não tem acesso a esta área".

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM):
1. "Hoje" fixado em `America/Sao_Paulo` via `clock.withZone`, sem mexer no bean UTC; citação "como na 005 e na 003" removida; T001 e T002 exigem teste com relógio fixo perto da meia-noite UTC; decisão na Q8 do Grill.
2. `Cotacoes` envolve `/cotacoes` e `/cotacoes/:id` com `podeAbrir(area, papel)`; T003 cobre a equipe abrindo as duas rotas por URL; decisão na Q9 do Grill.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: ff9feae

Rodada 1 resolvida. Pendente:
1. solutions.md (Regras de implementação, "Hoje") e tasks.md (T001/T002): o critério "relógio fixo em 2026-12-29T01:30Z = dia 28" não roda com o `RelogioTeste` atual (`backend/src/test/java/com/archmind/acesso/RelogioTeste.java`): só tem `avancar`/`reiniciar` a partir de `Instant.now()` e seu `withZone` devolve `this` (UTC). → Incluir em T001 ajustar `RelogioTeste` (fixar instante e `withZone` que respeite o fuso, sem quebrar a suíte) ou usar relógio de teste próprio; citar em "Testes" do Solutions.

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 2 (PM): T001 passou a incluir ajustar o `RelogioTeste` (fixar instante absoluto e `withZone` que respeite o fuso, sem quebrar a suíte anterior) ou relógio de teste próprio; "Testes" do Solutions cita a limitação do `RelogioTeste` atual.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 43c7278

Sem achados novos. Pendências das rodadas 1 e 2 resolvidas (fuso `America/Sao_Paulo`, guarda `podeAbrir`, `RelogioTeste` na T001).

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 6b26c32

1. frontend/src/paginas/Cotacoes.tsx:329 e :365: "Aceito em" usa `c.aceitoEm.slice(0, 10)` (dia UTC); aceite às 22h30 em São Paulo mostra o dia errado. → `dataBR(isoLocal(c.aceitoEm))` nos dois pontos e teste Playwright com `aceitoEm` perto da meia-noite UTC.
2. Agenda.tsx:171 e Layout.tsx:101-120: Agenda (cartão "Orçamento") e sino/`.barra-topo` sem print. → Gerar prints da Agenda (computador e celular), comparar com o protótipo e confirmar que o sino não desalinhou o cabeçalho.
3. estilo.css:715: `.sino-painel` com box-shadow; regras de tela proíbem sombra. → Remover, manter a borda de 1px.

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 1 (Revisor): (1) "Aceito em" usa `dataBR(isoLocal(...))` nos dois pontos, com teste Playwright em `America/Sao_Paulo` e `aceitoEm` 2026-12-29T01:30Z; (2) prints `agenda-computador.png` e `agenda-celular.png` em `screenshots/`, comparados com o protótipo (cartão "Orçamento" roxo, separado do "Prazo" laranja; sino não desalinhou o cabeçalho); (3) box-shadow removido de `.sino-painel`.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: fdc2fbc

Os três achados da rodada 1 resolvidos. Sem achados novos. T005 (PR e CI) é do orquestrador.
