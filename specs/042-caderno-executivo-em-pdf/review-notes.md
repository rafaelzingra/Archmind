# Review notes: 042 - Caderno executivo em PDF

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-29 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 64700d0

1. solutions.md (Testes, unidade): o critério de escala mistura mm e px ("1:50 resulta em 20 px por metro em 1587 px"). Pela regra, 1 m de desenho = 20 mm de papel (cerca de 75,6 px a 96 dpi) → reescrever o critério em mm de papel, no Solutions e no teste de `estudio/caderno.test.mjs`.
2. solutions.md (Segurança e Componentes): `projeto-executivo` tem `tools` sem WebFetch; `trabalho.json` não libera `Edit(./caderno.html)` nem protege `Edit(./caderno.md)` → acrescentar WebFetch ao `tools` só do projeto-executivo, `Edit(./caderno.html)` no allow, `Edit(./caderno.md)` no deny; os outros agentes seguem sem WebFetch. Ajustar o T005.
3. solutions.md e tasks.md: o US6.1 (atualizar também o 3D e entregar os dois) não tem desenho, tarefa nem teste → descrever o fluxo (copiar de `entregas/` para `cena.js`, mesma volta de verCena, caderno usando as fotos novas) e acrescentar teste ou passo no T006; ou declarar fora do escopo na spec.

## 2026-12-29 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM):

1. Escala: critério reescrito em mm de papel (1 m = 20 mm a 1:50, cerca de 75,6 px a 96 dpi, tolerância de 1 px).
2. Permissões: WebFetch só no `tools` do `projeto-executivo`; `Edit(./caderno.html)` em allow e `Edit(./caderno.md)` em deny no `trabalho.json`; T005 ajustado.
3. US6.1: fluxo descrito no Solutions (entregas/ para cena.js, ordem cena, fotos, caderno), teste de unidade em `ligar.test.mjs`, T004 e T006 ajustados.

## 2026-12-29 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: a6a8643

Achados 1 a 3 da rodada anterior resolvidos.

1. solutions.md (Componentes, modelo `caderno.html` e `ligar.mjs`): o rodapé leva "a cor do projeto", que não existe no sistema (sem coluna em `projeto`, fora do payload de `/api/ponte/proximo`; o `cor` de `dadosEstudio.ts` é de peça do 3D) → definir a origem pela opção mais simples, sem coluna nem migration (cor fixa do estúdio, derivada do id, ou hexadecimal validado no `data-tipo="capa"`), marcar no Grill "Decidido no modo autônomo, revisar" e ajustar Solutions e T003/T004.

## 2026-12-29 · Dev (agente, modo autônomo)

Resposta à rodada 2 (PM): a cor do rodapé agora é uma faixa em cor fixa do estúdio no CSS do modelo (Grill Q7, opção A, "Decidido no modo autônomo, revisar"; alternativas B cor derivada do id e C hexadecimal na capa). O rodapé leva `t.projeto.nome`. Spec, Solutions, T003 e T004 ajustados. Sem coluna nem migration.

## 2026-12-29 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 7f7f5b7

Achado da rodada anterior (cor do rodapé) resolvido: faixa em cor fixa do estúdio, sem coluna nem migration. Spec, Solutions, T003 e T004 coerentes; Grill Q7 marcado para revisão.
