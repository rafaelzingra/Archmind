# Plan: 027 - Tarefas e planner iguais ao protótipo

- **Ordem:** PATCH com `titulo` no servidor e regras puras em `dadosTarefas.ts` (com testes) primeiro; depois lista e planner; depois a janela da tarefa; por fim o celular e a validação.
- **Integração:** a janela e o aviso "Salvo" vêm da 024; lista e planner compartilham `Acoes` e a mesma abertura da janela. Contratos no [Solutions](solutions.md).
- **Riscos técnicos:** `Linha`/`Acoes` compartilhados entre lista e planner (Grill K2); trocar `window.confirm` por confirmação interna exige atualizar os testes que aceitavam o diálogo (K1); foco devolvido ao título depois de fechar, mesmo com a lista reordenada.
- **Validação:** `npx tsc -b`, `npm run test` e `./mvnw verify`; `docker compose up --build` e conferir lista, planner, janela (editar, excluir) e celular, no titular e na equipe.
