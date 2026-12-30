# Tasks: 018 - Instagram: conta e estatísticas

Feitas na `feat/018-instagram-conta-e-estatisticas`, criada a partir da `spec/018-instagram-conta-e-estatisticas` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na [spec](spec.md) e o desenho no [Solutions](solutions.md).

- [x] T001 [US5] **Dados e leitura combinada**: migration (`instagram_conexao`, `instagram_estado_login`, chave da semana com `fonte`, `externo_id` da publicação), `PUT` de semana só na linha `MANUAL`, `GET` e a ponte da 019 (`PonteController`) com a mesma leitura combinada por campo, teste de semana mista (`fonte` e `fontes`) no `GET` e na ponte, sem semanas duplicadas, `fonte` e `apagavel` nas publicações, 409 ao apagar publicação da Meta; `InstagramTest` e `InstagramSugestaoTest` passando
- [ ] T002 [US1, US3] **Conexão no servidor**: confere na documentação da Meta o retorno local sem HTTPS (Q1) e os nomes das métricas (Q8), registrando no `review-notes.md` (se o retorno local não valer, só o token colado fica na janela); `CifraToken`, `MetaClient` (HTTP e simulado), `SincronizaInstagram` (trava, busca das semanas, seguidor e publicações, e conferência de conta e situação antes de gravar), variáveis do `.env`, `conexao` no `GET`, iniciar, retorno público com `state`, token colado, escolher e desconectar, com a busca inicial feita pelo `SincronizaInstagram`; `InstagramConexaoTest` (conexão, 401 sem sessão, token cifrado, trava e sincronização que não grava após desconectar ou trocar de conta) passando
- [ ] T003 [US2, US4] **Atualização e renovação**: atualizar agora (`POST .../atualizar`) com intervalo de 60 s e os erros de Meta, renovação em 15 dias, `VENCIDA`, `@Scheduled` a cada 6 horas e ao subir; testes de atualizar, renovação, `VENCIDA` e do agendador passando
- [ ] T004 [US1 a US6] **Tela**: situação e botões no cabeçalho, `JanelaConexao`, retorno `?conexao=`, aviso na janela de semana, celular; prints de computador e celular comparados com o protótipo e teste Playwright passando
- [ ] T005 [US1] **Guia e entrega**: `docs/guia-meta.md` e `.env.example`; a entrega diz que a conexão real com a Meta (inclusive o retorno em `http://localhost`) está por testar (C8) e diz se a conferência da T002 não pôde ser feita

## Ordem

T001 antes de T002; T002 (que já traz a sincronização) antes de T003 e de T004; T003 e T004 são independentes entre si; T005 por último.
