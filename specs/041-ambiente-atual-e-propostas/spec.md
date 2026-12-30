# Spec: 041 - Ambiente atual e propostas

**Branch:** `spec/041-ambiente-atual-e-propostas` · **Data:** 2026-12-29 · **Origem:** Feature 041 da visão do produto, pedido do dono

## Contexto e limites

O Design 3D entrega uma solução só. Se a medida do lugar está errada, ela só descobre com o projeto pronto, e não há o que comparar com o cliente. Passa a ser um trabalho só, em rodadas: primeiro o ambiente como está hoje, depois duas propostas diferentes, e a escolha dela segue para o Projeto executivo.

**Fora de escopo:** busca de produto e preço (042); mais de duas propostas; misturar propostas sem devolver com comentário.

**Decisões:** as do roadmap (bloco da Feature 041) e as do [Grill](grill.md).

## Histórias

### US1 - Ver o ambiente como está hoje antes de qualquer proposta (P1)

Como arquiteta, quero conferir o 3D do ambiente atual, para corrigir a medida antes de o agente desenhar.

1. **Dado** um pedido de Design 3D para um lugar que já existe, **quando** o agente entrega, **então** a tela mostra o 3D do ambiente atual, a etiqueta "Ambiente atual" e os botões "Está certo, fazer as propostas" e "Devolver com comentário". Não há "Aprovar".
2. **Dado** o ambiente atual na tela, **quando** ela devolve com comentário, **então** o agente corrige o ambiente atual e entrega de novo na mesma fase.
3. **Dado** o ambiente atual na tela, **quando** ela toca em "Está certo, fazer as propostas", **então** o mesmo trabalho volta ao agente e, na rodada seguinte, ele entrega as propostas sobre o 3D confirmado.

### US2 - Comparar duas propostas e escolher uma (P1)

Como arquiteta, quero duas propostas realmente diferentes no mesmo 3D, para comparar com o cliente e escolher.

1. **Dado** a fase de propostas, **quando** o trabalho abre, **então** o 3D alterna entre "Atual" e as duas propostas, e cada proposta tem um cartão com a ideia, o porquê das escolhas, o que ganha e o que perde.
2. **Dado** os cartões, **quando** ela escolhe um, comenta se quiser e toca em "Aprovar", **então** a escolha fica gravada no trabalho. "Aprovar" só habilita com uma proposta escolhida.
3. **Dado** que ela quer ajustar, **quando** devolve com comentário, **então** o agente entrega de novo as duas propostas, com o comentário aplicado.

### US3 - A escolha segue para o executivo e para o PDF (P1)

Como arquiteta, quero que só a proposta escolhida avance.

1. **Dado** a aprovação com a proposta escolhida, **quando** o Projeto executivo começa (Feature 037), **então** o pedido dele diz qual proposta vale, e ele trabalha só nela.
2. **Dado** o trabalho aprovado, **quando** o PDF da entrega (039) é gerado, **então** ele diz qual proposta foi escolhida, traz a ideia dela e mostra só as fotos dela.

### US4 - Obra nova e pedidos pontuais (P2)

1. **Dado** obra nova, sem ambiente atual, **quando** o agente entrega a primeira rodada, **então** ela já traz as duas propostas, sem a versão "Atual".
2. **Dado** um pedido só de marcenaria ou de ajuste pontual, **quando** o agente entrega, **então** não há fase nem propostas, e a tela é a de hoje.

### Casos de borda

- Entrega antiga, sem fase, abre e é aprovada como hoje.
- O agente erra a fase (por exemplo, volta ao ambiente atual depois de "fazer as propostas", ou entrega só uma proposta): o `ligar.mjs` devolve o erro ao agente para corrigir, como já faz com o resto da entrega.
- Dois cliques em "Aprovar" ou em "fazer as propostas" valem uma vez (estado conferido no servidor, como hoje).
- Entrega de propostas não pode ser aprovada sem escolha; entrega "Ambiente atual" não pode ser aprovada.

## Regras

- **R1:** quem decide a fase é o agente, pelo pedido. A entrega diz a fase no campo `fase` do `resultado.json`: `atual` ou `propostas`. Sem `fase`, o trabalho é como hoje.
- **R2:** fase `atual` e fase `propostas` exigem 3D. Na fase `propostas` são exatamente duas propostas, com ideia, porquê, o que ganha e o que perde, cada uma ligada a uma versão do 3D. Se houve ambiente atual, a versão "Atual" continua no mesmo 3D.
- **R3:** o agente entende o espaço antes de desenhar (medidas, portas, janelas, tomadas, o que fica, o que pode mudar, uso) e usa as fotos de `recebido/` como referência do atual. Se ela pediu um método (design biofílico etc.), ele segue de verdade e diz onde aparece. Mudança que afeta outra parte atualiza 3D, textos e tabelas juntos.
- **R4:** as propostas são diferentes de verdade: partido, circulação ou uso mudam, não só cor e material. O agente diz isso na ideia de cada uma.
- **R5:** "Está certo, fazer as propostas" só existe na fase `atual`. Aprovar só existe sem fase ou na fase `propostas`, e nesta exige a escolha.
- **R6:** o comentário ao aprovar vai junto com a escolha para o próximo agente (037).
- **R7:** o PDF (039) de uma entrega com escolha mostra a proposta escolhida e as fotos dela.

## Interface

- **Referência:** sem protótipo. Tela do trabalho no Estúdio, estilos existentes.
- **Ações principais:** etiqueta da fase junto ao título; na fase `atual`, "Está certo, fazer as propostas" e "Devolver com comentário"; na fase `propostas`, cartões com opção "Escolher esta proposta", o comentário, "Aprovar" e "Devolver com comentário".
- **Vazio, carregando e erro:** aviso curto no rodapé com os textos "Propostas pedidas ao agente" e "Trabalho aprovado, proposta escolhida: <nome>"; erro e conflito como nas demais ações do trabalho.
- **No celular:** cartões em coluna, botões em largura total, sem rolagem lateral.

## Como saber que ficou certo

- **C1:** a entrega com `fase: atual` abre com os dois botões da US1 e sem "Aprovar"; a com `fase: propostas` abre com dois cartões e "Aprovar" desabilitado até a escolha.
- **C2:** "Está certo, fazer as propostas" devolve o mesmo trabalho com a rodada seguinte, e o pedido do agente diz que é a fase de propostas.
- **C3:** a entrega com fase errada, com uma proposta só ou com versão do 3D que não existe é recusada no `ligar.mjs` e devolvida ao agente.
- **C4:** a aprovação grava a escolha; o pedido do Projeto executivo e o PDF dizem qual proposta vale.
- **C5:** entregas sem fase se comportam como antes (testes existentes passam sem mudança).
- **C6:** com `node estudio/testar.mjs`, as três fases (atual, propostas e nova rodada com comentário) saem com fotos conferidas por humano: propostas diferentes entre si e no lugar certo.
