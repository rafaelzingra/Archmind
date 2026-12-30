# Tasks: 042 - Caderno executivo em PDF

Feitas na `feat/042-caderno-executivo-em-pdf`, criada a partir da `spec/042-caderno-executivo-em-pdf` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na [spec](spec.md) e o desenho no [Solutions](solutions.md).

- [x] T001 [US1, US2] **Servidor guarda e entrega o caderno**: migration, envio do PDF pela ponte, regra do `resultado`, `GET .../caderno`, e `EntregaEmArquivo` guardando o caderno em Arquivos no lugar do PDF simples; testes de integração passando ([Solutions](solutions.md))
- [x] T002 [US1, US2] **Tela do caderno**: seção com leitor, lista de pranchas, total e "Baixar o caderno (PDF)"; `Prancha` com `url`; prints de computador e celular e teste Playwright ([Solutions](solutions.md))
- [x] T003 [US5, US4] **Modelo e gerador do caderno**: `estudio/caderno.mjs`, `estudio/caderno.html` e `estudio/caderno.md`; recusas de segurança, escala, transbordo, página vazia, somas, asterisco e contagem de páginas; rodapé com nome do projeto e faixa na cor fixa do estúdio; PDF A3 e imagens por prancha; testes de unidade passando ([Solutions](solutions.md))
- [x] T004 [US1, US3, US4, US5] **`ligar.mjs` entrega o caderno**: conferência na volta de conserto, imagens ao agente, links só da lista, erro sem navegador, envio do PDF e `resultado.caderno`; `trabalho.mjs` e `testar.mjs` ajustados; ordem cena, fotos, caderno testada; nome do projeto (`t.projeto.nome`) passado ao modelo; testes de unidade passando ([Solutions](solutions.md))
- [x] T005 [US3, US4, US6] **Agente ensinado e lojas liberadas**: `projeto-executivo.md`, `estudio/CLAUDE.md`, `caderno.md` e `trabalho.json` (lojas em `allow`, `Edit(./caderno.html)` liberado, `Edit(./caderno.md)` negado; `WebFetch` só no `tools` do `projeto-executivo`), produto real, regras de carga, folga e aparelho, medida a confirmar e 3D atualizado junto (esta regra só no `projeto-executivo.md`) ([Solutions](solutions.md))
- [ ] T006 [US1 a US6] **Teste real com o Claude**: caderno de um 3D inventado com `node estudio/testar.mjs`; páginas abertas uma a uma e modelo e instruções corrigidos até saírem limpos, incluindo link que abre e domínio fora da lista recusado, e um produto que muda uma medida atualizando 3D e caderno juntos (C5, US6)

## Ordem

T001 antes de T002; T003 antes de T004; T004 e T005 antes de T006. T001 e T003 são independentes entre si, assim como T002 e T004.
