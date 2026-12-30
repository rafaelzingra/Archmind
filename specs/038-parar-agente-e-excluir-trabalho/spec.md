# Spec: 038 - Parar agente e excluir trabalho

**Branch:** `spec/038-parar-agente-e-excluir-trabalho` · **Data:** 2026-12-30 · **Origem:** Feature 038 da visão do produto, pedido do dono

## Contexto e limites

Depois de pedir um trabalho ao Estúdio, ela não consegue parar o agente (que gasta o limite do plano dela) nem tirar da lista um pedido errado ou repetido. Passa a poder parar o que está na fila ou em andamento e excluir o que não está em andamento.

**Fora de escopo:** pausar e continuar do mesmo ponto; recuperar trabalho excluído; excluir vários de uma vez.

**Decisões:** as do roadmap (bloco da Feature 038) e as do [Grill](grill.md). A Feature 019 deixou o parar e o excluir do pedido de Instagram para esta: a regra vale também para ele, na tela Instagram.

## Histórias

### US1 - Parar o agente (P1)

Como arquiteta, quero parar um trabalho na fila ou em andamento, para não gastar limite com um pedido errado.

1. **Dado** um trabalho "Em andamento" ou "Refazendo com seu comentário", **quando** toco em "Parar" na lista ou na tela dele, **então** ele vira "Parado" e o agente para em poucos segundos.
2. **Dado** o agente parado, **então** nenhum processo do Claude daquele trabalho (nem o que ele abriu, nem o navegador do 3D ou do caderno) fica aberto, no Windows e fora dele.
3. **Dado** um trabalho parado, **então** vejo "Tentar de novo" e "Excluir". "Tentar de novo" refaz do começo a rodada que parou, com o mesmo pedido e comentário.
4. **Dado** que parei uma rodada refeita (depois de devolver), **então** as rodadas anteriores continuam, inclusive o caderno em PDF delas; só o que a rodada parada tinha feito pela metade é descartado.
5. **Dado** um resultado que chega depois de parar (ou de excluir), **então** ele é ignorado.
6. **Dado** o trabalho parado, **então** o próximo agente não é chamado e o aviso de falha não aparece.

### US2 - Excluir o trabalho (P1)

1. **Dado** um trabalho que não está em andamento (Esperando você, Aprovado, Parado, Não deu certo), **quando** toco em "Excluir" e confirmo, **então** ele some da lista do Estúdio, do projeto, dos contadores e do que os outros agentes recebem.
2. **Dado** um trabalho em andamento, **então** "Excluir" não existe; a tela oferece "Parar e excluir", que faz os dois em um passo, com a mesma confirmação.
3. **Dado** a confirmação de um trabalho aprovado com PDF, **então** ela avisa que o PDF continua em Arquivos.
4. **Dado** um trabalho excluído, **então** o que nasceu dele fica: o PDF em Arquivos, os trabalhos que vieram depois dele, as tarefas e os roteiros já criados.
5. **Dado** a confirmação, **quando** cancelo, **então** nada muda.

### US3 - No pedido de Instagram (P2)

1. **Dado** o painel "Roteiros sugeridos" com o agente pensando, **quando** toco em "Parar", **então** ele vira "Parado" com "Pedir de novo" e "Excluir".
2. **Dado** uma sugestão esperando conferência, **quando** toco em "Excluir" e confirmo, **então** o painel se esvazia e posso pedir outra.

### Casos de borda

- Dois cliques em Parar, ou parar quando o agente acabou de entregar: vale o que chegou primeiro; o outro mostra "O trabalho já mudou. Atualize a tela." sem erro técnico.
- Programa do Estúdio desligado: parar e excluir funcionam do mesmo jeito; ao ligar de novo, o trabalho parado não é assumido.
- Projeto arquivado: parar e excluir seguem a regra de somente leitura (recusados).
- Trabalho excluído enquanto outra janela o tem aberto: a tela diz "Este trabalho foi excluído" e volta à lista.

## Regras

- **R1:** só os estados "Em andamento" e "Refazendo" podem ser parados; só os demais podem ser excluídos.
- **R2:** parar e excluir exigem login do escritório do trabalho. O trabalho de Instagram só o titular vê, então só ele para ou exclui.
- **R3:** o PDF de uma entrega aprovada fica em Arquivos, com o mesmo rótulo de entrega do agente, e o servidor nunca o recria.
- **R4:** o caderno rascunho (PDF do trabalho) e o resultado saem do armazenamento junto com o trabalho excluído.
- **R5:** a pasta de trabalho no computador, com os arquivos do cliente, é apagada quando o trabalho para.

## Interface

- **Referência:** sem protótipo. Ações discretas, no estilo dos botões claros que já existem na lista e na tela do trabalho.
- **Ações principais:** "Parar" (trabalho andando), "Tentar de novo" e "Excluir" (parado), "Excluir" (demais) e "Parar e excluir" (andando, ação secundária). Excluir pede confirmação em janela, com o nome do trabalho, "Excluir" e "Cancelar"; a confirmação diz "Não dá para desfazer." e, quando é o caso, que o PDF continua em Arquivos.
- **Vazio, carregando e erro:** "Parado" é um estado novo na lista, com o texto "Você parou este trabalho." Falha ao parar ou excluir: "Não consegui parar. Tente de novo." / "Não consegui excluir. Tente de novo." No celular as ações cabem na largura, sem rolagem lateral, e a janela de confirmação ocupa a largura.

## Como saber que ficou certo

- **C1:** parar um trabalho andando o deixa "Parado" e o agente para em até 5 segundos, sem processo do Claude nem navegador daquele trabalho aberto. A conclusão exige os testes automáticos que provam isso com processos de teste (Windows e fora dele). A conferência com o Claude real fica registrada como feita ou pendente e não bloqueia o merge.
- **C2:** resultado, caderno e falha enviados depois de parar ou excluir não mudam nada.
- **C3:** "Tentar de novo" de um parado refaz o trabalho; excluir um trabalho some dele de lista, projeto, sugestões do Estúdio e do que os outros agentes recebem.
- **C4:** o PDF aprovado segue em Arquivos depois de excluir o trabalho, e o servidor não quebra nem o recria.
- **C5:** pedido de Instagram para e se exclui na tela Instagram.
- **C6:** nenhum comportamento existente muda (aprovar, devolver, tentar de novo de falha, sequência da 037).
