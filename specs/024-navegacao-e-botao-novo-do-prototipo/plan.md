# Plan: 024 - Navegação e botão Novo do protótipo

- **Ordem:** servidor (`local`) primeiro, por ser independente e pequeno; depois a lista de áreas e o `Layout` (menu, topo, celular); depois pendências e sino; depois a janela e o "Novo"; por fim a retirada dos formulários antigos, só quando o "Novo" já cobre os quatro tipos.
- **Integração:** `PendenciasProvider` e o aviso "Salvo" ficam no `Layout`; `Novo` e o sino os usam. O "Novo" avisa o provedor depois de salvar (`EVENTO_AVISOS`). Contratos no [Solutions](solutions.md).
- **Retirada do modo de criação:** `Compromisso.tsx` e a rota `novo` saem na T006, junto da reescrita do teste de `agenda.spec.ts` (ver [Solutions](solutions.md)). Critérios C10 a C14 ficam nas T003 a T005.
- **Riscos técnicos:** foco preso e devolvido (cobrir com teste de teclado); muitas chamadas do sino (intervalo de 15 s e só com a aba visível); nome de arquivo (`Aviso.tsx` e `Avisos.tsx` são parecidos; prefira nomes distintos, como `Salvo.tsx`); testes antigos dependem dos botões que saem (atualizar junto de cada remoção).
- **Validação:** `npx tsc -b` antes do Playwright; `npm run test` e `./mvnw verify`; `docker compose up --build` e conferir menu, "Novo" dos quatro tipos e sino com o titular, a equipe e o login desligado, no computador e no celular.
