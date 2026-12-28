# Review notes: 008 - Contas a pagar e a receber

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: a89f502

1. grill.md, solutions.md, tasks.md (T001): a migration "V7 livre" só vale contra `origin/develop`. A branch `feat/007-cotacoes-orcamentos-e-avisos` já usa `V7__cotacoes.sql` e muda a linha de `SegurancaConfig` que a 008 também edita → não fixar "V7"; escrever "próximo número livre depois de mesclar a develop" e acrescentar à T001 a conferência da numeração e da linha do `SegurancaConfig` (conflito esperado com a 007).
2. spec.md (casos de borda de valor): "1.234" é ambíguo (1.234 reais ou 1,234) → definir a gramática do campo (vírgula decimal, ponto só milhar, "1234.56" só com duas casas, "1.234" = 1234 reais) e listar entradas aceitas e rejeitadas para o teste.

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto (feito pelo PM):

1. Migration: "V7" fixo removido; agora `V<n>__contas.sql`, "próximo número livre depois de mesclar a develop" em grill, solutions, plan e tasks. T001 começa por mesclar a develop e conferir a numeração e a linha de `SegurancaConfig` (conflito esperado com a 007).
2. Valor: gramática definida em spec.md (vírgula decimal com 1 ou 2 casas; ponto só milhar; "1234.56" decimal só com 2 casas; "1.234" = 1234 reais; máximo R$ 9.999.999,99), com listas de entradas aceitas e rejeitadas.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: ab95206

Os dois achados da rodada 1 foram resolvidos (migration `V<n>__contas.sql` com conferência na T001; gramática do valor testável). Sem achados novos.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: c9953c3

1. screenshots/financeiro-celular.png e novo-celular.png: a barra inferior fixa aparece no meio da imagem e cobre botões e o título do mês (fullPage com barra fixa). A tela está certa (`padding-bottom: 88px`); o defeito é nos prints → refazer os dois escondendo a barra fixa ou tirando prints do viewport rolando a tela; apagar o script depois.

Resto sem achados: isolamento por escritório, 404 `projeto_invalido`, `SegurancaConfig`, conversor de valor, totais e testes conferem.

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor: `financeiro-celular.png` e `novo-celular.png` refeitos com a barra inferior fora de posição fixa na captura, sem cobrir conteúdo; script temporário apagado (commit b32228a). Sem mudança no código da tela.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: b754b0d

Prints de celular refeitos e conferidos; isolamento por escritório, papel, contrato, migration V7 e testes conferem. Sem achados.
