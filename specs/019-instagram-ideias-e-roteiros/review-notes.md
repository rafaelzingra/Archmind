# Review notes: 019 - Instagram: ideias e roteiros

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: FAIL · etapa: solutions-plan-tasks · commit: fd32233

1. solutions.md (Contrato de API, "Estúdio" e "Segurança"): `/api/estudio/**` não é rota do titular. `GET /api/estudio/trabalhos/{id}` devolve `resultado` e `comentario`; `GET /api/estudio` devolve `titulo` (inclui o assunto). A equipe leria as ideias e o motivo, com números do Instagram. → Para trabalho do agente `instagram`, só o titular vê `resultado`, `comentario` e assunto; para a equipe, `resultado: null` e título genérico. Teste de equipe lendo lista e detalhe; ajustar o aviso de `Trabalho.tsx` para quem não é titular.
2. solutions.md (`POST /api/instagram/sugestoes`) e tasks.md (T001/T002): "um pedido em andamento por vez" só é conferido antes de inserir; dois pedidos simultâneos criam dois trabalhos. → Tornar atômico (índice único parcial na migration ou trava na transação) e testar dois pedidos simultâneos.

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM):

1. Aceito. Para trabalho do agente `instagram`, só o titular vê `resultado`, `comentario`, `decisoes` e assunto no Estúdio; a equipe recebe `resultado`/`comentario` nulos e título genérico. Aviso de `Trabalho.tsx` ajustado, teste de equipe incluído, nova Q8 no Grill (decidido no modo autônomo, revisar).
2. Aceito. Índice único parcial `trabalho_instagram_aberto` (escritório, agente `instagram`, estados ANDANDO/PRONTO/DEVOLVIDO) com 409 `sugestao_em_andamento` na violação; `tentar` responde 409 `use_instagram` para esse agente. Teste de dois pedidos simultâneos incluído.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: ae390d0

Os dois achados da rodada 1 foram resolvidos (leitura pela equipe no Estúdio e pedido simultâneo com índice único parcial). Sem achado novo.
