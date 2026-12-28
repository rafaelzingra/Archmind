# Review notes: 008 - Contas a pagar e a receber

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: a89f502

1. grill.md, solutions.md, tasks.md (T001): a migration "V7 livre" só vale contra `origin/develop`. A branch `feat/007-cotacoes-orcamentos-e-avisos` já usa `V7__cotacoes.sql` e muda a linha de `SegurancaConfig` que a 008 também edita → não fixar "V7"; escrever "próximo número livre depois de mesclar a develop" e acrescentar à T001 a conferência da numeração e da linha do `SegurancaConfig` (conflito esperado com a 007).
2. spec.md (casos de borda de valor): "1.234" é ambíguo (1.234 reais ou 1,234) → definir a gramática do campo (vírgula decimal, ponto só milhar, "1234.56" só com duas casas, "1.234" = 1234 reais) e listar entradas aceitas e rejeitadas para o teste.
