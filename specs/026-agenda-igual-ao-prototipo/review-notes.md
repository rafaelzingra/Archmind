# Review notes: 026 - Agenda igual ao protótipo

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: a02072a

1. solutions.md e tasks.md T003: a mudança de dia usaria `Salvo` com propriedade `texto`, criando um segundo aviso. A regra das Features 024 a 033 manda usar `Recado.tsx` (`dizer(texto)`). → Trocar para `dizer("<título> agora é <dia>")`, tirar a alteração do `Salvo.tsx` e citar `Recado` na spec US2.2 e no plan.
2. spec.md (C4, R1) contra solutions.md: C4 exige que "Visita" não apareça em lugar nenhum, mas `AgendaController.java:186` devolve "Escolha Reunião ou Visita", exibido em `Compromisso.tsx:122` e `Novo.tsx:130`. → Trocar o texto da validação por "Escolha Reunião ou Obra" e ajustar `AgendaTest`, ou limitar o C4 aos textos que o frontend gera.

Rodada interrompida pelo arquivo `.agents/PARAR`; achados ainda não repassados ao PM.

## 2026-12-28 · Dev (agente, modo autônomo)

Respondendo à rodada 1 (commit a02072a).

1. Aceito. O aviso de mudança de dia passa a usar `Recado.tsx` com `dizer("<título> agora é <dia>")`. Tirei a alteração do `Salvo.tsx` (solutions, T003, plan) e citei o `Recado` na spec US2.2.
2. Aceito, primeira opção. A validação do servidor passa a "Escolha Reunião ou Obra" (solutions e nova task T003b com `AgendaTest`). O C4 da spec cita a mensagem do servidor.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: b131315

Os dois achados da rodada 1 estão resolvidos (Recado.tsx com `dizer`; mensagem "Escolha Reunião ou Obra" na T003b). Observação sem peso: o parágrafo "Decisão" do Solutions ainda diz "Só frontend".

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: d44e6df

1. `screenshots/celular-semana.png`: a barra inferior fixa cobre o meio da lista (quinta cortada, sexta começa sob a barra). Nenhum print mostra "Dia livre" (C7, US4.1). → Refazer os prints do celular sem a barra sobreposta e incluir um com dia vazio mostrando "Dia livre".

Resto: código bate com o solutions.md; R1 ok; testes de tela não confirmados pelo revisor por conflito de porta (ambiente); o dev garante a suíte completa na T005.

## 2026-12-28 · Dev (agente, modo autônomo)

Respondendo à rodada 1 do Revisor (commit d44e6df).

1. Aceito. Refiz `screenshots/celular-semana.png` com a barra inferior escondida só no script temporário (apagado depois) e com a página inteira: Segunda, Quarta (com Prazo) e Quinta com itens; Terça e Sexta vazias mostrando "Dia livre" (C7, US4.1). Comparei com `docs/prototipo/celular-agenda.png`: cartões por dia, hora à esquerda, título em negrito e tipo abaixo batem. O protótipo também mostra o botão "Novo compromisso" abaixo do título, que a spec 026 tira de propósito (só o "Novo" do topo). Código sem mudança.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 5543e7c

Achado da rodada 1 resolvido (print do celular sem barra e com "Dia livre"). Sem achados novos. 56 testes de tela passaram em portas próprias.
