# Tasks: 019 - Instagram: ideias e roteiros

Feitas na `feat/019-instagram-ideias-e-roteiros`, criada a partir da `spec/019-instagram-ideias-e-roteiros` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na [spec](spec.md) e o desenho no [Solutions](solutions.md).

- [x] T001 [US1, US2] **Trabalho do escritório no servidor**: migration (`projeto_id` nulo, `fonte` `AGENTE`), `Agente.INSTAGRAM`, `left join` em `EstudioController`, `PonteController` e `EntregaEmArquivo`, `sugestoes()` sem agente sem etapa, índice único parcial do pedido aberto, 409/400 do Estúdio para o agente novo (inclusive `tentar`), conteúdo do trabalho oculto à equipe no Estúdio; testes de regressão do Estúdio passando ([Solutions](solutions.md))
- [x] T002 [US1, US2, US3] **Endpoints do Instagram e da ponte**: `sugestao` no `GET`, pedir, aprovar, devolver, `escritorio` e `proibidos` na ponte, validação do `resultado` de `roteiros`; `InstagramSugestaoTest` passando ([Solutions](solutions.md))
- [ ] T003 [US3] **Agente e `ligar.mjs`**: `instagram.md`, `estudio/CLAUDE.md`, `montarPedido` e `verificar` sem projeto e com `roteiros`/`proibidos`, `testar.mjs` com pedido sem projeto; testes de unidade passando ([Solutions](solutions.md))
- [ ] T004 [US1, US2] **Painel "Roteiros sugeridos"**: botão, janela do assunto, estados, ideias abertas, escolha, aprovar e devolver, marca "Sugestão do agente", `projeto: null` no Estúdio, aviso de `Trabalho.tsx` para titular e equipe e agente fora de "Pedir trabalho"; prints de computador e celular e teste Playwright ([Solutions](solutions.md))
- [ ] T005 [US1 a US3] **Teste real com o Claude**: `node estudio/testar.mjs` com dados inventados, com e sem números; instruções corrigidas até as ideias saírem específicas, sem dado de cliente e sem desempenho inventado (C5)

## Ordem

T001 antes de T002; T002 antes de T004; T001 antes de T003; T003 e T004 antes de T005. T003 e T004 são independentes entre si.
