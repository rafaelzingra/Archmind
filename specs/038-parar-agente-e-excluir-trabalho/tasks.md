# Tasks: 038 - Parar agente e excluir trabalho

Feitas na `feat/038-parar-agente-e-excluir-trabalho`, criada a partir da `spec/038-parar-agente-e-excluir-trabalho` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na [spec](spec.md) e o desenho no [Solutions](solutions.md).

- [ ] T001 [US1, US2, US3] **Servidor para e exclui**: migration do estado `PARADO`, `POST .../parar`, `DELETE .../trabalhos/{id}` (com `parar=1`), `tentar` aceitando `PARADO`, PDF em Arquivos preservado, caderno apagado do armazenamento, Instagram só titular (403 `sem_permissao`); `caderno_pendente_chave`, `entrega_agente` (gravada por `GuardaArquivos.guardar`/`EntregaEmArquivo` em todo PDF novo, testado pelo fluxo normal de aprovar) e a ponte do caderno condicionada à `vez`; ponte responde 409 ao que chega depois; testes de integração passando ([Solutions](solutions.md))
- [ ] T002 [US1] **`ligar.mjs` encerra tudo ao parar**: `processos.mjs`, sinal de 3 s, árvore de processos encerrada (Windows e fora dele), navegador do 3D e do caderno incluídos, pasta apagada, nada enviado depois, segue para o próximo pedido; caso de parar durante o envio (409 em `caderno` e `resultado` não vira falha); testes de unidade passando com processo neto ([Solutions](solutions.md))
- [ ] T003 [US1, US2] **Tela do Estúdio**: estado "Parado", "Parar", "Tentar de novo", "Excluir", "Parar e excluir" e janela de confirmação com o aviso do PDF, na lista e na tela do trabalho; prints de computador e celular e teste Playwright ([Solutions](solutions.md))
- [ ] T004 [US3] **Tela Instagram**: "Parar", "Pedir de novo" e "Excluir" no painel de sugestões; prints e teste Playwright ([Solutions](solutions.md))
- [ ] T005 [US1 a US3] **Conferência com o Claude real**: parar um trabalho de verdade com o `ligar.mjs`, no Windows, e ver pela lista de processos que nenhum `claude` nem navegador do trabalho ficou aberto; ajustar o que escapar. Sem Claude logado, registra-se como pendente no `review-notes.md` e o merge não espera por ela (C1)

## Ordem

T001 antes de T003 e T004; T002 é independente de T001 e de T003/T004; T005 depende de todas as outras. T003 e T004 podem andar juntas depois da T001.
