# Grill: 028 - Orçamento com valores e Cotações do protótipo

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 007 (cotações), 024 (janela comum, "Novo" e "Salvo") e 025 (projeto e "Editar dados"), todas entregues; 006 fornece a tarefa do lembrete. Nada fica pendente.
- **Insumos externos:** nenhum.

## Perguntas

### Q1 - O que libera "Marcar como enviado"?

- **A (recomendada):** total maior que zero; etapa em branco vale zero (ela pode não cobrar o executivo).
- **B:** as quatro etapas preenchidas, mesmo com zero.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (obriga a digitar "0" em etapa não contratada).

### Q2 - Onde guardar os valores?

- **A (recomendada):** quatro colunas em centavos na própria `cotacao`, gravadas por um endpoint próprio enquanto ela preenche.
- **B:** tabela de itens do orçamento (uma linha por etapa).
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (as quatro etapas são fixas pelo protótipo; tabela é excesso agora).

### Q3 - Como criar a tarefa do lembrete?

- **A (recomendada):** a tela usa `POST /api/tarefas` existente, sem projeto, para amanhã; nada novo no servidor.
- **B:** endpoint da cotação que cria a tarefa e marca o lembrete.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (permitiria "Está nas suas tarefas" persistente, ao custo de coluna e endpoint; o protótipo não pede).

### Q4 - Onde ela informa prazo e área do projeto criado no aceite?

O roadmap diz "até ela informar".

- **A (recomendada):** o `PUT /api/projetos/{id}` passa a aceitar `prazo` e `areaM2`, e a janela "Editar dados" (025) ganha os dois campos.
- **B:** sem tela; só pela API.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (deixa o "até ela informar" sem caminho).

### Q5 - Prazo e área opcionais em todo projeto?

- **A (recomendada):** colunas passam a aceitar vazio, mas o formulário "Novo projeto" (`POST /api/projetos`) continua exigindo os dois; só o aceite cria sem eles.
- **B:** opcionais também no formulário.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (muda a 003 sem o roadmap pedir).

### Q6 - Quem pode editar o pedido e quando?

- **A (recomendada):** só o titular (como o resto de Cotações), enquanto o pedido está aberto; aceito e recusado devolvem 409.
- **B:** também depois de aceito.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (o projeto já foi criado a partir dos dados; editar o pedido não o alteraria).

### Q7 - O "Cliente aceitou" mostra algo antes de criar?

- **A (recomendada):** não; um clique cria, e o aviso "Projeto criado" com "Ver projetos" aparece na tela.
- **B:** confirmação antes de criar.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (o roadmap pede um clique, como no protótipo).

## Riscos

- **K1:** prazo e área nulos no projeto tocam `ProjetoController`, `ProjetoServico`, `AgendaController`, `EstudioController`, `PonteController`, `Projeto.tsx`, `Projetos.tsx`, `Painel.tsx`, `dadosPainel.ts` e `etapas.ts` (tipo `Projeto`, atraso). Tratar nulo em todos e testar cada um.
- **K2:** `cotacoes.spec.ts`, `CotacoesTest` e testes de avisos usam "Orçamento enviado", "Aceitar" com prazo e área e "Abrir projeto". Atualizar na mesma task, sem enfraquecer.
- **K3:** pedido registrado em "Novo" tem assunto e mensagem de espaço reservado (`dadosNovo.ts`); "A definir" vale para esses textos.
- **K4:** valor em reais na tela e centavos na API: converter só em um lugar (`numero.ts`/`pedidos.ts`), com teste de arredondamento.
