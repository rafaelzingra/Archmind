# Review notes: 019 - Instagram: ideias e roteiros

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: FAIL · etapa: solutions-plan-tasks · commit: fd32233

1. solutions.md (Contrato de API, "Estúdio" e "Segurança"): `/api/estudio/**` não é rota do titular. `GET /api/estudio/trabalhos/{id}` devolve `resultado` e `comentario`; `GET /api/estudio` devolve `titulo` (inclui o assunto). A equipe leria as ideias e o motivo, com números do Instagram. → Para trabalho do agente `instagram`, só o titular vê `resultado`, `comentario` e assunto; para a equipe, `resultado: null` e título genérico. Teste de equipe lendo lista e detalhe; ajustar o aviso de `Trabalho.tsx` para quem não é titular.
2. solutions.md (`POST /api/instagram/sugestoes`) e tasks.md (T001/T002): "um pedido em andamento por vez" só é conferido antes de inserir; dois pedidos simultâneos criam dois trabalhos. → Tornar atômico (índice único parcial na migration ou trava na transação) e testar dois pedidos simultâneos.
