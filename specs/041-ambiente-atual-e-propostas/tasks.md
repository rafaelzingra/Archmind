# Tasks: 041 - Ambiente atual e propostas

Feitas na `feat/041-ambiente-atual-e-propostas`, criada a partir da `spec/041-ambiente-atual-e-propostas` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na [spec](spec.md) e o desenho no [Solutions](solutions.md).

- [x] T001 [US1, US2] **Servidor com fase e escolha**: migration, `devolver` com `propostas`, `aprovar` com `escolha` e recusas, `escolha` e `fasePedida` nas respostas e no `instrucoes` do próximo agente; testes de integração passando ([Solutions](solutions.md))
- [x] T002 [US1, US2] **Entrega conferida no `ligar.mjs`**: `verificar`, `verificarFase`, `verificarVersoes`, linha da fase no `pedido.md`, `versao`, `cena.versoes` e ids vindos do palco, seleção e redução de fotos por versão; testes de unidade passando ([Solutions](solutions.md))
- [x] T003 [US1, US2, US4] **Tela do trabalho com as fases**: etiqueta, botão "Está certo, fazer as propostas", cartões com escolha e "Aprovar" condicionado; prints de computador e celular e teste Playwright ([Solutions](solutions.md))
- [ ] T004 [US3] **PDF com a proposta escolhida**: seção e fotos só da versão escolhida; teste do PDF ([Solutions](solutions.md))
- [ ] T005 [US1, US2, US3, US4] **Agentes ensinados**: `design-3d.md`, `projeto-executivo.md`, `estudio/CLAUDE.md` e `estudio/cena.md` com as fases, as propostas, o método e a escolha ([Solutions](solutions.md))
- [ ] T006 [US1, US2, US3] **Teste real com o Claude**: três fases com `node estudio/testar.mjs` e dados inventados; fotos abertas e instruções do agente corrigidas até as propostas saírem diferentes e no lugar certo (C6)

## Ordem

T001 antes de T003 e T004; T002 antes de T005 e T006; T005 antes de T006. T001 e T002 são independentes entre si, assim como T003 e T004.
