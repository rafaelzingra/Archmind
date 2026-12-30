# Review notes: 020 - Corrigir cadastros

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 22f1144

1. solutions.md e tasks.md (T003): o Estúdio não tem guarda para decidir sobre trabalho de projeto arquivado. `devolver` leva a DEVOLVIDO e `tentar` a ANDANDO, o que põe agente para trabalhar em projeto arquivado (contraria R4/C5). Trabalho PRONTO de projeto arquivado segue "esperando decisão" no Painel e no Estúdio. → Escolher (a) recusar devolver, tentar e decisão com 409 projeto_arquivado ou (b) exigir arquivar só sem PRONTO pendente; marcar no Grill, T003 e testes.
2. solutions.md: `ProjetoServico.criar` só confere se o cliente existe; cliente arquivado seria aceito por chamada direta. → criar responde 409 cliente_arquivado; incluir em T001/T003 e teste.
3. solutions.md (Segurança, K2): proteção contra corrida não funciona em READ COMMITTED. → insert de trabalho_agente lê o projeto com for share, ou arquivar trava a linha com for update antes de conferir; escrever no Solutions e dar teste de concorrência ou o motivo de não ter.
4. solutions.md e tasks.md (T003): `exigirAtivo` no ponto comum "confere se o projeto existe" (AgendaController.validar compartilhado por criar e PUT) pode barrar edição de item já existente ou deixar mover para projeto arquivado; falta o mesmo para PATCH tarefas e contas. → regra: recusa quando o projetoId informado é arquivado e diferente do atual; testar mover compromisso.
5. plan.md: afirmação de que Painel, Agenda etc. consomem GET /api/projetos não confere; prazos vêm de /api/agenda. → corrigir texto; testar GET /api/agenda (prazos) e dados de projetos do Painel no K1.
