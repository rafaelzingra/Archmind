# Grill: 009 - Painel do escritório

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** todas entregues. 005: `GET /api/agenda` (compromissos, prazos e, desde a 007, `orcamentos`). 006: `GET /api/tarefas`. 007: `GET /api/cotacoes` e `GET /api/avisos` (vazio para equipe). 008: `GET /api/contas` e as funções de totais e vencidas em `paginas/dinheiro.ts`. 003: `GET /api/projetos`. A 002 dá `areas.ts` (menu, celular e guarda de rota) e `sessao.tsx` (papel).
- **Insumos externos:** nenhum. Os números do protótipo são exemplos.

## Perguntas

### Q1 - De onde vêm os dados do painel?

- **A (recomendada):** do navegador, chamando as APIs que já existem, e somando com as funções das telas de origem. Cumpre "só mostra dados que já existem", não cria rota nem segunda regra de soma, e as contas, tarefas e a agenda de hoje seguem a data do navegador. Os avisos de cotação seguem o relógio do servidor (America/Sao_Paulo, 007); pode haver diferença por pouco tempo perto da meia-noite, aceita.
- **B:** endpoint `GET /api/painel` agregado no servidor.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (fuso fixo e regra duplicada; ganha em número de chamadas, que é pequeno aqui).

### Q2 - O que entra em "Precisa de você"?

- **A (recomendada):** itens que já têm ação em outra tela: avisos de cotação (`GET /api/avisos`: orçamento atrasado, a vencer, pedido novo), contas abertas vencidas e tarefas atrasadas. Sem item de agente (fora de escopo). Ordem por urgência: atrasado, vencida, a vencer, tarefa atrasada, novo.
- **B:** só cotações e contas, sem tarefas.
- **C:** também contas a vencer em 7 dias.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (tarefa atrasada também pede ação e a 006 já define "atrasada"), C (a lista cresce e o mês já aparece no Financeiro).

### Q3 - O que a equipe vê?

- **A (recomendada):** tarefas atrasadas, agenda de hoje (sem orçamentos) e "Projetos ativos". Nada de cotações, contas ou caixa, e a tela nem chama essas APIs.
- **B:** a equipe vê o painel inteiro menos caixa.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (Cotações é só do titular desde a 007; mostrar o indicador vazaria o dado).

### Q4 - Qual é o indicador "Projetos ativos"?

- **A (recomendada):** todos os projetos do escritório, com "N em obra". Não existe estado de concluído nem arquivado (a 020 é futura), então "ativo" é todo projeto.
- **B:** só os que não estão em Obra.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (confunde com o "em obra" do protótipo, que é subtítulo).

### Q5 - Qual período dos indicadores de caixa?

- **A (recomendada):** o mês de hoje, por vencimento, igual à 008; "em atraso" soma as a receber abertas vencidas de qualquer mês, como o resumo da 008.
- **B:** mês navegável no painel.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (o painel não é configurável; o Financeiro já navega meses).

### Q6 - O painel atualiza sozinho?

- **A (recomendada):** carrega ao abrir e quando a aba volta a ficar visível; sem consulta periódica (o sino da 007 já avisa de pedido novo).
- **B:** consulta a cada 15 s como Cotações.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (seis chamadas a cada 15 s sem necessidade).

### Q7 - O painel vira tela inicial?

- **A (recomendada):** sim: `/painel` é o destino de login, de `/` e de rota desconhecida, e o primeiro item do menu. A visão diz "ao entrar, ela vê".
- **B:** manter Projetos como inicial.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (contraria o resultado esperado).

## Riscos

- **K1:** muitas chamadas ao abrir. Tratado: cinco a seis leituras pequenas, em paralelo, cada bloco independente; filtrar por período vira ajuste se pesar (mesmo K1 da 008).
- **K2:** a equipe ver dado de caixa ou cotação. Tratado: a tela não chama essas APIs, a API recusa cotações e contas (403) e devolve avisos vazios, e há teste de rede.
- **K3:** número do painel divergir da tela de origem. Tratado: funções compartilhadas e teste que compara com os mesmos dados.
