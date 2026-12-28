# Tasks: 002 - Acesso ao escritório

Feitas na `feat/002-acesso-ao-escritorio`, criada a partir da `spec/002-acesso-ao-escritorio` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [x] T001 [US1, US2] **Conta e sessão no servidor**: `V2__acesso.sql`, `GET /api/entrada`, `POST /api/conta`, `POST|GET|DELETE /api/sessao`, filtro de sessão com usuário e papel carregados do banco, bloqueio após 5 falhas por e-mail (`tentativa_login`, 429 igual com ou sem conta), `JWT_SECRET` sem padrão e com valor fixo nas propriedades de teste, `COOKIE_SECURE` (`.env.example` e compose); `/api/saude` segue público; testes de C1 e C2 passam em `./mvnw verify`, junto com a suíte da 001
- [x] T002 [US3, US4] **Convites e equipe no servidor**: `GET /api/equipe`, criar e revogar convite, `GET` e aceite de `/api/convites/{token}`, regra de `TITULAR` para `/api/equipe/**` na configuração central; testes de C3 e C4 passam em `./mvnw verify`
- [x] T003 [US1, US2, US3] **Telas de entrada, cadastro e convite**: `/entrar`, `/criar-conta`, `/convite/:token`, contexto de sessão, redirecionamento sem sessão para `/criar-conta` ou `/entrar` conforme `GET /api/entrada` (`precisaCriarConta`), com redirecionamento cruzado se a rota não combina; teste Playwright com `page.route` em `/api/entrada` para `true` e `false`, `/estado` público e `saude.spec.ts` da 001 ajustado para `/estado`; testes Playwright de erro de login e aceite de convite passam em `npm run test`
- [x] T004 [US3, US4] **Menu por papel e tela Equipe**: `areas.ts`, menu lateral e barra do celular com "Mais", "Em breve", "Você não tem acesso a esta área", tela "Equipe" com convite, copiar link e revogar; testes Playwright de menu do titular e da equipe (computador e celular) passam; prints em `screenshots/` feitos fora da suíte, por script temporário apagado depois, e comparados com o protótipo (menu da equipe sem Cotações)
- [x] T005 [US1 a US4] **CI verde e validação ponta a ponta**: `README.md` explica o primeiro acesso em até 3 linhas (C7); `docker compose up --build` com banco vazio permite criar a conta, convidar e entrar como equipe; PR para a `develop` com o check "CI results" verde

## Ordem

T001, depois T002 (usa a sessão); T003 pode andar junto com T002; T004 depois de T003; T005 por último.
