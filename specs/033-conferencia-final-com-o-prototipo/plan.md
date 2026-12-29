# Plan: 033 - Conferência final com o protótipo

- **Ordem:** o teste e a semeadura dos dados de exemplo primeiro, para ver as diferenças como falhas; depois percorrer tela por tela (navegação e Novo, Painel, Agenda, Tarefas, Cotações, Projetos, Financeiro, Instagram), corrigindo; por fim o celular e a validação.
- **Integração:** nenhuma API nova. A conferência reaproveita telas das features 024 a 032 e seus testes. Lista e teste no [Solutions](solutions.md).
- **Riscos técnicos:** correção de texto quebrar teste antigo (Grill K2): rodar `npm run test` a cada tela. Datas do protótipo fixas (K3). Lista grande (K1).
- **Validação:** `npx tsc -b`, `npm run test` e `./mvnw verify`; `docker compose up --build`, percorrer a lista no computador e no celular, comparar com os prints de `docs/prototipo/` e escrever no PR as correções e as diferenças com o motivo.
