# Spec: 019 - Instagram: ideias e roteiros

**Branch:** `spec/019-instagram-ideias-e-roteiros` · **Data:** 2026-12-30 · **Origem:** Feature 019 da visão do produto

## Contexto e limites

Na tela Instagram (032) ela guarda roteiros, mas precisa ter a ideia e escrever cada um sozinha. Passa a poder pedir a um agente do Estúdio, sem conectar a conta (018): ele lê os projetos do escritório, o assunto que ela der e, se existirem, os números e publicações que ela informou à mão, e propõe três ideias com motivo e roteiro em cenas. As que ela aprova entram em "Roteiros", de onde ela já cria a tarefa de gravação.

**Fora de escopo:** conectar a conta (018); publicar ou agendar; gerar imagem ou vídeo; responder comentários; parar ou excluir o trabalho (038).

**Decisões:** as do roadmap (bloco da Feature 019) e as do [Grill](grill.md).

## Histórias

### US1 - Pedir ideias (P1)

Como arquiteta, quero tocar em "Sugerir roteiros", dizer o assunto se quiser e receber três ideias, para não começar do zero.

1. **Dado** a tela Instagram, **quando** toco em "Sugerir roteiros", **então** uma janela pergunta o assunto (opcional) e "Pedir ideias" envia o pedido.
2. **Dado** o pedido enviado, **então** o painel "Roteiros sugeridos" mostra "O agente está pensando" com o passo atual, e o resultado aparece nele sozinho.
3. **Dado** o programa do Estúdio desligado, **então** o painel diz "O programa do Estúdio não está ligado neste computador" e o pedido espera.
4. **Dado** um pedido ainda não aprovado, **quando** peço outro, **então** o botão fica desligado e diz por quê.

### US2 - Ler e decidir (P1)

1. **Dado** o resultado, **então** o painel mostra três ideias, cada uma com título, formato, "Por que esta ideia" e as cenas (tempo e texto), abertas ao tocar.
2. **Dado** as ideias, **quando** marco as que gostei e toco em "Aprovar escolhidas", **então** cada uma entra em "Roteiros" como roteiro normal, marcado "Sugestão do agente", e o painel se esvazia.
3. **Dado** as ideias, **quando** devolvo com comentário, **então** o agente refaz as três com o comentário aplicado.
4. **Dado** nenhuma ideia marcada, **então** "Aprovar escolhidas" fica desligado.
5. **Dado** um roteiro aprovado, **quando** toco em "Criar tarefa de gravação", **então** vale o que a 032 já faz.

### US3 - Específico do escritório, sem dado de cliente (P1)

1. **Dado** projetos no escritório, **então** as ideias partem deles pelo tipo e pela solução ("apartamento de 60 m² com home office").
2. **Dado** números informados à mão, **então** o motivo cita o que funcionou ("o antes e depois teve o dobro de visualizações do carrossel").
3. **Dado** que não há números, **então** o agente diz isso na observação e não cita desempenho.
4. **Dado** nome de cliente ou de projeto, endereço, valor em reais ou imagem de cliente no texto, **então** o `ligar.mjs` devolve o erro ao agente, que corrige antes de entregar.

### Casos de borda

- Sem projeto nem número no escritório: o agente usa só o assunto e o que um escritório de arquitetura pode mostrar, e diz isso na observação.
- A equipe abre o trabalho no Estúdio: vê o estado e o aviso, sem assunto nem ideias.
- Dois pedidos ao mesmo tempo: um é criado e o outro recebe o aviso de que já há um em andamento.
- Pedido que falha: o painel mostra o erro e "Pedir de novo" fica liberado.
- Dois cliques em "Aprovar escolhidas" não criam roteiros duplicados.
- Roteiros que ela já tem entram na leitura do agente, para ele não repetir.

## Regras

- **R1:** o trabalho é do escritório, sem projeto. Só o titular pede, aprova, devolve e vê o conteúdo (assunto, ideias, comentário), inclusive pelo Estúdio, onde a equipe vê só a existência e o estado do trabalho. Só um pedido aberto por escritório, garantido pelo banco.
- **R2:** exatamente três ideias. Título até 120 caracteres, formato até 60, motivo até 500, de 1 a 12 cenas, tempo até 40 e texto até 300 (R4 da 032).
- **R3:** o roteiro aprovado usa a estrutura da 032, com origem `AGENTE`. Aprovar não chama outro agente.
- **R4:** as ideias não aprovadas somem junto com o trabalho aprovado. Quem quer outras pede de novo ou devolve antes.
- **R5:** dado do cliente nunca entra em roteiro (R6 do `estudio/CLAUDE.md`). A conferência mecânica pega nomes de cliente e de projeto, "R$" e e-mail ou telefone; endereço e imagem ficam por conta da instrução e do teste real.
- **R6:** o agente propõe e ela decide; nada é publicado.

## Interface

- **Referência:** protótipo, tela "Instagram", painel "Roteiros sugeridos", em `docs/prototipo/fonte/` (`telas.html`). Diferença consciente: o protótipo só mostra a lista de roteiros dobráveis e o texto de análise fixo (que seria inventado); o botão "Sugerir roteiros", a janela do assunto, o motivo, as caixas de escolha e o devolver seguem o padrão visual das telas existentes (Janela, botões, estados da 024).
- **Ações principais:** "Sugerir roteiros" (no cabeçalho do painel), "Aprovar escolhidas", "Devolver com comentário".
- **Vazio, carregando e erro:** sem pedido, o painel explica o que o agente usa e mostra o botão. Pensando: passo e aviso de que pode levar alguns minutos. Erro: mensagem e "Pedir de novo".
- **No celular:** painel em coluna única, botões com 44 px.

## Como saber que ficou certo

- **C1:** o pedido cria um trabalho do agente Instagram, sem projeto, que a ponte entrega com projetos anonimizados e números informados.
- **C2:** o resultado com três ideias aparece no painel; mais ou menos de três, limites estourados ou nome de cliente são recusados.
- **C3:** aprovar escolhidas cria os roteiros com origem `AGENTE`, uma vez só, e eles aparecem em "Roteiros" com "Criar tarefa de gravação" funcionando.
- **C4:** devolver com comentário refaz as ideias; a equipe (não titular) não pede, aprova nem devolve e também não lê assunto nem ideias pelo Estúdio.
- **C5:** pedido de teste real, com dados inventados, com e sem números: ideias específicas, sem dado de cliente e sem desempenho inventado.
- **C6:** o agente não aparece em "Pedir trabalho" do Estúdio, e o Estúdio lista o trabalho sem quebrar por não ter projeto.
