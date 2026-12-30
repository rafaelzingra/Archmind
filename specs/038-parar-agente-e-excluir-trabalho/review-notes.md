# Review notes: 038 - Parar agente e excluir trabalho

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 30b22d3

1. solutions.md (parar, K3/US1.4): o parar só apaga o PDF do caderno se o `resultado` guardado não tem `caderno`; com a rodada 2 parada depois do envio do PDF, o PDF da rodada 2 fica no lugar do da rodada 1. O UPDATE do `caderno` não confere `vez` nem estado, então PDF que chega depois de parar/excluir grava em trabalho parado ou fica órfão. → Definir como a rodada anterior mantém o PDF; condicionar o UPDATE a `vez` e estado `ANDANDO`/`DEVOLVIDO`, apagar o arquivo se 0 linhas; testes de integração (parar rodada 2 depois do PDF; PDF depois de parar e de excluir).
2. solutions.md (Regras comuns): autorização do Instagram vaga. → `parar` e `excluir` conferem papel TITULAR para agente `instagram` antes de qualquer estado; fixar o erro (403 `sem_permissao` ou 404); testes com equipe e outro escritório, sem conteúdo na resposta.
3. grill.md Q3 / solutions.md (excluir): PDF de entrega excluída vira arquivo comum e o `EstudioController` (l. 201-203) passaria a sugerir Revisão por causa dele. → Tratar no Solutions (marca que sobrevive) ou registrar como aceito no Grill; teste de `sugestoes` após excluir um aprovado.
4. solutions.md (`ligar.mjs`) e T002: falta teste da corrida "parou durante o envio" (409 em `caderno` e `resultado` não vira falha). → Caso em `ligar.test.mjs` e na T002.
5. spec.md (C1, US1.2) e T005: falta dizer como conclui se a conferência real não puder ser feita. → Conclusão exige testes automáticos (Windows e fora); conferência real registrada como feita ou pendente, sem bloquear o merge.
