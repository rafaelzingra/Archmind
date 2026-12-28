# Review notes: 032 - Instagram com números informados à mão

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: a823b70

1. solutions.md / tasks.md T001: "rotas só para o titular" sem dizer como se impõe. Incluir `/api/instagram/**` em `.hasRole("TITULAR")` na `SegurancaConfig` (ou checagem de papel no controller) e manter teste de 403 para a equipe em todas as rotas, inclusive `POST .../tarefa`.
2. spec.md (R1, R5) / solutions.md: "hoje" vem de `Clock` UTC. Usar `Hoje.de(clock)` (fuso America/Sao_Paulo) e acrescentar teste de virada de dia perto da meia-noite.
3. solutions.md (Contrato de API): 404 genérico `nao_encontrado`. Usar `publicacao_nao_encontrada` e `roteiro_nao_encontrado`; a tela mapeia para "Item não encontrado".
4. solutions.md (Backend): o insert de tarefa não é reaproveitável de `TarefaController.criar`. Dizer que o `InstagramController` repete o insert dentro de `TransactionTemplate`/`@Transactional` com `select ... for update` no roteiro filtrado por `escritorio_id`, ou extrair serviço compartilhado como task.
