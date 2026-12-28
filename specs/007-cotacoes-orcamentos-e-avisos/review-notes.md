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
