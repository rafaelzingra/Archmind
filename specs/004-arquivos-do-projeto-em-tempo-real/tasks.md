# Tasks: 004 - Arquivos do projeto em tempo real

Feitas na `feat/004-arquivos-do-projeto-em-tempo-real`, criada a partir da `spec/004-arquivos-do-projeto-em-tempo-real` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [x] T001 [US1, US2, US3] **Armazenamento e API de arquivos**: serviço `storage` com versão fixa no `docker-compose.yml`, `V4__arquivos.sql`, envio, listagem e link temporário, tudo filtrado pelo escritório da sessão; testes de C1, C2 e C3 passam em `./mvnw verify`, junto com a suíte anterior
- [x] T002 [US1, US2, US3] **Aba "Arquivos" na tela**: abas na página do projeto, envio com erro por arquivo, lista com versão atual e histórico, abrir PDF e imagem na página e baixar os demais; testes Playwright passam em `npm run test`
- [x] T003 [US4] **Atualização automática**: a lista consulta a cada 5 s, para com a aba escondida e retoma ao voltar, descarta resposta velha; testes Playwright passam; prints da aba "Arquivos" em `screenshots/` (computador e celular), feitos fora da suíte por script temporário apagado depois e comparados com o protótipo
- [x] T004 [US1 a US4] **CI verde e validação ponta a ponta**: `docker compose up --build` permite enviar, versionar, abrir e baixar, e duas janelas veem a mudança em até 10 s (C4); PR para a `develop` com o check "CI results" verde

## Ordem

T001, T002 e T003 em sequência (a tela usa o contrato do servidor e a atualização usa a lista); T004 por último.
