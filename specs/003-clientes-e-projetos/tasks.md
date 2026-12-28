# Tasks: 003 - Clientes e projetos

Feitas na `feat/003-clientes-e-projetos`, criada a partir da `spec/003-clientes-e-projetos` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [x] T001 [US1, US2, US3, US4] **Clientes e projetos no servidor**: `V3__projetos.sql`, `GET /api/clientes`, endpoints de projetos (projeto e cliente novo na mesma transação), abertura por id e avanço de etapa atômico, tudo filtrado pelo escritório da sessão; testes de C1, C2 e C3 passam em `./mvnw verify`, junto com a suíte anterior
- [x] T002 [US1, US2] **Lista de projetos e cadastro na tela**: troca o "Em breve" de `/projetos` pela lista (vazio, cartões no celular, prazo vencido) e pelo formulário "Novo projeto" com cliente novo ou existente e erros de campo; testes Playwright passam em `npm run test`
- [x] T003 [US3, US4] **Página do projeto**: `/projetos/:id` com etapa, prazo, área e dados do cliente, botão de avançar (some em Obra), "Projeto não encontrado" e mensagem de etapa desatualizada; testes Playwright passam; prints da lista e da página em `screenshots/` (computador e celular), feitos fora da suíte por script temporário apagado depois e comparados com o protótipo
- [ ] T004 [US1 a US4] **CI verde e validação ponta a ponta**: `docker compose up --build` permite criar projetos, avançar até Obra e ver a lista; PR para a `develop` com o check "CI results" verde

## Ordem

T001, depois T002 e T003 em sequência (a página usa a lista e o tipo `Projeto`); T004 por último.
