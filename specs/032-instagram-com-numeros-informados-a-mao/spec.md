# Spec: 032 - Instagram com números informados à mão

**Branch:** `spec/032-instagram-com-numeros-informados-a-mao` · **Data:** 2026-12-28 · **Origem:** Feature 032 da visão do produto

## Contexto e limites

A área Instagram está vazia. O objetivo é ela acompanhar o resultado das últimas quatro semanas e guardar roteiros de vídeo, digitando os números, antes de existir a ligação com a conta.

**Fora de escopo:** ligar a conta (018); roteiro sugerido por agente (019); publicar; editar uma publicação ou roteiro já salvo (apaga e cria de novo).

**Decisões:** as do roadmap (entrada manual; dados guardados de um jeito que a 018 possa preencher; sem números, a tela explica como começar e não mostra exemplos; tarefa de gravação na próxima sexta) e as do [Grill](grill.md). Só o titular acessa.

## Histórias

### US1 - Ver o resultado (P1)

Como arquiteta, quero ver as últimas quatro semanas, para saber se o Instagram está andando.

1. **Dado** números informados, **então** a tela mostra "Visualizações por semana" em quatro barras (a semana atual e as três anteriores, rótulo "14 a 20 dez"), com o valor sobre cada barra, altura proporcional à maior e semana sem número com barra vazia e "-" (R1).
2. **Dado** o painel "Conta", **então** mostra Seguidores (com "N a mais" ou "N a menos" contra a semana anterior informada), Visualizações, Interações e Visitas ao perfil (somas das quatro semanas; "no período" e, em Interações, "curtidas, comentários e salvos"); o que nunca foi informado mostra "-" (R2).
3. **Dado** publicações, **então** "O que mais funcionou" lista até três, das mais visualizadas, com título, "Vídeo, 6 jan" e visualizações.
4. **Dado** nada informado em lugar nenhum, **então** a tela explica como começar ("Informe os números da semana, as publicações e os roteiros nos botões abaixo") e não mostra barras, valores nem exemplos. Cada painel sem dado diz o que falta ("Nenhuma publicação ainda").

### US2 - Informar os números da semana (P1)

1. **Dado** o botão "Informar números da semana", **quando** clica, **então** abre janela (024) com a semana (as quatro, "14 a 20 dez"; a atual já escolhida), Visualizações, Seguidores, Interações e Visitas ao perfil, todos opcionais, mas ao menos um.
2. **Dado** a semana já informada, **então** a janela volta preenchida e "Salvar" corrige os valores; mostra "Salvo" e a tela atualiza.
3. **Dado** campo com negativo, decimal ou acima do limite, **então** erro no campo (R3).

### US3 - Informar publicações (P1)

1. **Dado** "Informar publicação", **então** a janela pede título, formato (Vídeo, Carrossel, Foto), data e visualizações; "Salvar" mostra "Salvo" e a lista de "O que mais funcionou" se atualiza.
2. **Dado** uma publicação listada, **então** "Apagar" pede confirmação e a remove.

### US4 - Roteiros com cenas (P1)

1. **Dado** "Novo roteiro", **então** a janela pede título, formato livre ("Vídeo de 30 segundos") e as cenas (tempo e descrição), com "Adicionar cena"; de 1 a 12 cenas (R4).
2. **Dado** a lista "Roteiros", **então** cada um mostra título, formato e "Ver"; ao abrir, mostra as cenas em ordem e o botão muda para "Fechar".
3. **Dado** roteiro aberto sem tarefa, **quando** clica em "Criar tarefa de gravação", **então** nasce a tarefa "Gravar: <título>" para a próxima sexta, o botão vira "Está nas suas tarefas", o recado diz "Tarefa criada para sexta" e a tarefa aparece em Tarefas (R5).
4. **Dado** o roteiro já com tarefa, **então** reabrir a tela ou clicar de novo não cria outra; se a tarefa for apagada em Tarefas, o botão volta.
5. **Dado** "Apagar roteiro", **então** pede confirmação e remove roteiro e cenas, sem apagar a tarefa já criada.

### US5 - Celular (P2)

1. **Dado** o celular, **então** os painéis ficam em coluna única, as quatro barras cabem sem rolar de lado e botões e campos ficam ao alcance do polegar.

### Casos de borda

- Falha ao carregar: mensagem geral. 404 ao apagar ou criar tarefa de item que sumiu: "Item não encontrado" e a lista recarrega.
- Equipe não vê a área (já vale pela 024); chamada direta responde 403.
- Semana fora das quatro mostradas: 400 no servidor.

## Regras

- **R1:** semana vai de segunda a domingo, pelo dia de hoje no servidor, no fuso America/Sao_Paulo (`Hoje.de(clock)`). Altura da barra = valor / maior valor das quatro.
- **R2:** seguidores é um retrato da semana (não se soma); os outros três somam as quatro semanas. A diferença de seguidores é entre a última semana informada e a informada antes dela; sem duas, mostra só o número.
- **R3:** inteiros de 0 a 999.999.999; vazio = não informado (não é zero).
- **R4:** título até 120 caracteres; formato até 60; tempo até 40; cena até 300.
- **R5:** a próxima sexta é a primeira sexta depois de hoje (sexta e fim de semana contam a seguinte). O vínculo roteiro-tarefa é guardado no servidor.
- **R6:** todo dado tem a origem (`MANUAL` aqui); a 018 grava a mesma estrutura com outra origem.

## Interface

- **Referência:** protótipo, tela "Instagram", em `docs/prototipo/fonte/` (`telas.html`, `comportamento.js`). Diferença consciente: o subtítulo diz "Últimas quatro semanas, com os números que você informa", pois a conta não está conectada; o texto de análise fixo do protótipo não entra (seria inventado).
- **Ações principais:** informar números, informar publicação, novo roteiro, ver roteiro, criar tarefa de gravação, apagar.
- **Vazio, carregando e erro:** como nos casos de borda e US1.4.
- **No celular:** US5.

## Como saber que ficou certo

- **C1:** com números, quatro barras proporcionais, painel Conta com soma e diferença de seguidores, top três de publicações.
- **C2:** sem nada, só a explicação de como começar, sem exemplos.
- **C3:** informar semana, publicação e roteiro grava, mostra "Salvo" e aparece ao reabrir; semana informada de novo corrige.
- **C4:** "Criar tarefa de gravação" cria uma tarefa única para a próxima sexta e persiste "Está nas suas tarefas".
- **C5:** validações (limites, ao menos um número, 1 a 12 cenas) com erro no campo.
- **C6:** só o titular acessa; apagar exige confirmação.
- **C7:** disposição e textos como o protótipo, no computador e no celular.
