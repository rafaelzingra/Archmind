# Grill: 038 - Parar agente e excluir trabalho

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 011 (agentes e `ligar.mjs`), 037 (sequência), 039 (PDF em Arquivos), 041 (propostas), 042 (caderno) e 019 (pedido de Instagram) constam como concluídas em `docs/visao-do-produto.md`, e o código está na `develop`. A 019 deixou parar e excluir para esta feature. Nada pendente.
- **Insumos externos:** nenhum para construir e testar no sistema. A conferência real (parar um agente com o `ligar.mjs` e ver que não sobra processo) precisa de Claude Code instalado e logado neste computador, de quem opera. Não bloqueia a construção; fica como última task.

## Perguntas

### Q1 - Como o agente fica sabendo que parou, em poucos segundos?

- **A (recomendada):** o sinal que o `ligar.mjs` já manda ao sistema (`/passo`) passa de 20 para 3 segundos. Trabalho parado ou excluído responde 409 (já responde assim para quem perdeu a vez), e o `ligar.mjs` encerra tudo.
- **B:** conexão aberta (SSE ou WebSocket) do sistema para o `ligar.mjs`.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (mecanismo novo para ganhar poucos segundos; o sinal é local, no mesmo computador, e custa uma gravação pequena a cada 3 segundos).

### Q2 - O que acontece com o trabalho parado de uma rodada devolvida?

- **A (recomendada):** estado novo `PARADO`; a rodada fica como estava e as anteriores continuam. "Tentar de novo" volta para o estado de antes (Refazendo se a rodada é a segunda ou mais, Em andamento se é a primeira), como o "Tentar de novo" da falha.
- **B:** parar de uma rodada devolvida volta ao "Esperando você" da entrega anterior.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (esconde que ela parou e confunde: a entrega antiga, já devolvida, apareceria como se fosse nova).

### Q3 - Excluir um trabalho aprovado com PDF em Arquivos

- **A (recomendada):** o PDF fica em Arquivos e o trabalho some. A marca de "entrega do agente" sobrevive numa coluna própria (`entrega_agente`), para o PDF não passar a ser sugerido à Revisão nem enviado aos agentes como arquivo do projeto. O servidor só cria PDF para trabalho aprovado que existe, então não recria.
- **B:** apagar também o PDF de Arquivos.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (contraria a decisão do roadmap: o PDF já faz parte do projeto, que pode ter sido enviado ao cliente). Escolhida a opção mais conservadora (nada visível muda): virar arquivo comum faria a Revisão ser sugerida por causa do PDF e o agente recebê-lo em `recebido/`.

### Q4 - Parar e excluir valem para o pedido de Instagram?

- **A (recomendada):** sim, só para o titular, na tela Instagram. Parar e excluir usam os mesmos endpoints; "Tentar de novo" não existe para ele (a tela diz "Pedir de novo", que cria outro pedido).
- **B:** não, só os trabalhos de projeto.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (deixaria o pedido de Instagram sem saída, e o fora de escopo da 019 já o mandou para esta feature).

### Q5 - Pedir de novo depois de parar o Instagram

- **A (recomendada):** o `PARADO` sai do índice de "um pedido aberto por escritório", então ela pode pedir outro sem excluir o parado.
- **B:** exigir excluir o parado antes.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (passo a mais sem ganho: o painel mostra só o pedido mais novo).

### Q6 - Parar derruba o `ligar.mjs` inteiro?

- **A (recomendada):** não. Só os processos do trabalho (Claude, o que ele abriu, navegador do 3D e do caderno) são encerrados, e o programa segue buscando o próximo pedido. Cada processo é registrado ao abrir e encerrado como árvore (`taskkill /T /F` no Windows, grupo de processos fora dele).
- **B:** encerrar e religar o `ligar.mjs`.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (ela teria de reabrir a janela; atualização automática do programa já existe e não deve ser misturada).

## Riscos

- **K1:** processo filho que escapa (no Windows, `shell: true` cria um `cmd` entre o `ligar.mjs` e o Claude). Mitigação: encerrar a árvore, e conferir com o Claude real, olhando a lista de processos (C1).
- **K2:** parar no instante em que o agente entrega. Mitigação: o servidor decide por quem chegou primeiro (trava da linha); o perdedor é ignorado, nunca grava resultado parcial.
- **K3:** PDF de caderno enviado antes do resultado e depois ignorado. Mitigação: o PDF novo fica pendente até o resultado ser aceito; `parar` e `excluir` apagam o pendente e a ponte recusa PDF de trabalho parado.
