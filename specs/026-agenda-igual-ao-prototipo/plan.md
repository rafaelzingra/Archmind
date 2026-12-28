# Plan: 026 - Agenda igual ao protótipo

- **Ordem:** regras puras em `semana.ts` (com testes) primeiro; depois a semana no computador; depois a janela do compromisso e a mudança de dia; por fim o celular e a validação.
- **Integração:** a janela vem da 024 e o aviso de mudança de dia usa o `Recado`; a Agenda só passa os dados. Contratos no [Solutions](solutions.md).
- **Riscos técnicos:** arrastar HTML5 em teste (Grill K2); grade com número variável de colunas (usar variável CSS, não largura fixa); trocar o link do compromisso por botão não pode perder o foco devolvido (C8); atualizar os testes que usam "Visita" e "Orçamento" junto da mudança (K1).
- **Validação:** `npx tsc -b`, `npm run test` e `./mvnw verify`; `docker compose up --build` e conferir semana com e sem fim de semana, janela, arrastar e a lista do celular, no titular e na equipe.
