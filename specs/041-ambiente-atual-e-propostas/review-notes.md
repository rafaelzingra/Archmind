# Review notes: 041 - Ambiente atual e propostas

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-29 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 312e4e1

1. solutions.md: a versão "Atual" só é conferida quando a rodada anterior foi `atual`; numa rodada de propostas devolvida com comentário ela pode sumir sem erro → `ligar.mjs` grava em `resultado.cena` a lista de ids de versões; `verificarVersoes` exige `atual` sempre que alguma rodada anterior tiver `atual`; caso novo nos testes de unidade.
2. grill.md (Q5) e solutions.md: teto de 18 fotos sem regra de seleção; `slice(0,16)` cortaria a noturna; "cabe em 8 MB" não foi medido e `RESULTADO_MAXIMO` devolve 422 → definir a regra (por versão, 5 primeiras vistas e a noturna); `ligar.mjs` reduz fotos ou qualidade até caber antes de enviar; teste com 3 versões e muitas vistas.

## 2026-12-29 · Dev (agente, modo autônomo)

Resposta à rodada 1: (1) `ligar.mjs` grava `resultado.cena.versoes`; `verificarVersoes` exige `atual` quando a rodada anterior foi `atual` ou a lista anterior já tinha `atual`; caso novo nos testes de unidade. (2) Seleção de fotos por versão: 5 primeiras vistas + noturna (máx. 6, noturna nunca cortada); `ligar.mjs` reduz vistas (5,4,3,2) até o total em base64 ficar abaixo de 5 MB, antes do teto de 8 MB; teste com 3 versões e muitas vistas. Grill Q5, Solutions, Plan e T002 atualizados.

## 2026-12-29 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: ff36cc9

Os dois achados da rodada 1 estão resolvidos. Observação para o código: se, com o mínimo de 2 fotos por versão, o total ainda passar de 5 MB, o `ligar.mjs` deve dar erro claro ou aviso.

## 2026-12-29 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: ver `git log` (rodada 1)

1. tasks.md (T006): marcada como feita sem registro do teste real com o Claude nas três fases → registrar o resultado de cada fase (pedido, propostas, fotos conferidas) em `specs/041-.../`; se não der, desmarcar.
2. solutions.md:55: Testes diz "422 sem escolha", mas contrato e código dão 400 `invalido` → corrigir o texto.

## 2026-12-29 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 915809b (rodada 2)

Achados 1 e 2 da rodada 1 resolvidos.

1. screenshots/ e frontend/tests/estudio.spec.ts (`AMBIENTE_ATUAL`): fixture usa `CENA_FASES` com 3 versões mas `versoes: ["atual"]`, então o 3D mostra abas que o ambiente atual real não tem; no celular as abas ficam atrás de "Tela cheia"; print `celular-fase-propostas-topo.png` com 3D em branco → cena só com `atual`; reservar espaço ao botão "Tela cheia" no celular; refazer prints esperando o 3D desenhar.
2. estudio.spec.ts:530 e Trabalho.tsx (`fazerPropostas`): falta teste de "fazer as propostas" com comentário (`{propostas:true, comentario}`), de devolver na fase `atual` e na fase `propostas` (só `comentario`) → casos curtos.

## 2026-12-29 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: ed7ba62 (rodada 3)

Achados da rodada 2 resolvidos (fixture `CENA_ATUAL`, botão "Tela cheia" fora das abas no celular, prints refeitos, três testes de devolver). Critérios C1 a C6 e R1 a R7 atendidos; sem vazamento entre escritórios.
