# Spec: 009 - Painel do escritório

**Branch:** `spec/009-painel-do-escritorio` · **Data:** 2026-12-28 · **Origem:** Feature 009 da visão do produto

## Contexto e limites

Hoje, para saber o que fazer primeiro, é preciso abrir Cotações, Financeiro, Agenda, Tarefas e Projetos. Esta feature cria a tela "Painel", a primeira ao entrar: o que pede decisão, a agenda do dia e os indicadores de projetos, cotações e caixa. Cada item leva à tela de origem. Depende de 005, 006, 007 e 008, já entregues.

**Fora de escopo:** indicadores de Instagram e de agentes (e os itens "Agente terminou" do protótipo); painel configurável; exportar relatório; botão "Novo" do protótipo; dado novo, tabela nova ou rota nova na API.

**Decisões:** da visão do produto: o painel só mostra dados que já existem nas outras telas; a equipe não vê os indicadores de caixa. Do Grill: o painel lê as APIs que existem e soma no navegador; a equipe também não vê Cotações, que já é só do titular; o painel substitui Projetos como tela inicial.

## Histórias

### US1 - Ver o que pede decisão (P1)

Como titular, quero ver primeiro o que depende de mim, para começar pelo que importa.

1. **Dado** o painel aberto, **quando** carrega, **então** o bloco "Precisa de você" lista, nesta ordem: orçamentos atrasados, contas vencidas (a receber e a pagar), orçamentos a vencer (hoje ou amanhã), tarefas atrasadas e pedidos novos de cotação.
2. **Dado** um item, **quando** o leio, **então** vejo título, situação em destaque ("Venceu em 10 jan", "Vence amanhã", "Chegou hoje") e uma ação que leva à origem: orçamento e pedido a `/cotacoes/:id`, conta a `/financeiro?mes=AAAA-MM&aba=receber|pagar` do vencimento, tarefa a `/tarefas`.
3. **Dado** mais de 8 itens, **quando** vejo o bloco, **então** aparecem os 8 primeiros e "Ver mais N" mostra os demais.
4. **Dado** nada pendente, **então** vejo "Nada pede decisão agora".

### US2 - Ver a agenda de hoje (P1)

Como usuário, quero ver o que tenho hoje, para me organizar.

1. **Dado** o painel, **quando** carrega, **então** o bloco "Hoje" lista por horário os compromissos do dia (hora, título, projeto), seguidos dos prazos de projeto e dos orçamentos com prazo hoje; cada um leva a `/agenda/compromissos/:id`, `/projetos/:id` ou `/cotacoes/:id`.
2. **Dado** o bloco, **quando** clico em "Ver a semana", **então** abro `/agenda`.
3. **Dado** dia sem nada, **então** vejo "Nada na agenda de hoje".

### US3 - Ver os indicadores (P1)

Como titular, quero números de projetos, cotações e caixa, para ter o retrato do escritório.

1. **Dado** o painel, **então** vejo quatro indicadores, cada um levando à sua tela: Projetos ativos (total de projetos, "N em obra"; leva a `/projetos`); Orçamentos a enviar (pedidos em `A_ENVIAR`, "N pedidos novos"; leva a `/cotacoes`); A receber no mês (contas a receber em aberto com vencimento no mês de hoje, "R$ X em atraso" com as a receber vencidas de qualquer mês); Saldo previsto do mês (mesma conta da 008, mês de hoje).
2. **Dado** os mesmos dados da 008 (contas) e da 007 (cotações), **então** os números do painel são iguais aos da tela de origem.
3. **Dado** "Projetos em andamento", **então** vejo até 5 projetos por prazo (nome, cliente, etapa, prazo, "atrasado" se vencido e fora de Obra), cada um leva a `/projetos/:id`, e "Ver todos" leva a `/projetos`.

### US4 - Painel da equipe (P1)

Como usuário da equipe, quero um painel sem dados do escritório que não são meus.

1. **Dado** usuário da equipe, **quando** abre o painel, **então** vê "Precisa de você" só com tarefas atrasadas, "Hoje" (compromissos e prazos, sem orçamentos) e o indicador Projetos ativos; sem indicadores de cotações e de caixa, sem contas e sem pedidos.
2. **Dado** a equipe, **então** a tela não chama as APIs de cotações e de contas.

### US5 - Tela inicial e menu (P1)

1. **Dado** login ou a rota `/`, **quando** entro, **então** caio em `/painel`; rota desconhecida também.
2. **Dado** o menu e a barra do celular, **então** "Painel" é o primeiro item, para titular e equipe.

### Casos de borda

- Uma API do painel falha: só o bloco dela mostra "Não foi possível carregar" com "Tentar de novo"; os outros seguem. Itens de "Precisa de você" que dependem da API que falhou não aparecem e o bloco avisa que está incompleto.
- Dia de hoje é o do navegador (data local); o título é "Quarta, 13 de janeiro" (dia da semana e data).
- Pedido novo e orçamento do mesmo pedido: um pedido aparece uma vez, no estado mais urgente (atrasado, a vencer, novo).
- Conta vencida baixada, tarefa concluída e pedido já tratado não aparecem.
- Escritório sem projetos: indicador 0 e "Nenhum projeto em andamento".

## Regras

- **R1:** só dados que já existem; nenhum endpoint novo (`docs/arquitetura.md`). Quem já filtra por escritório e papel continua filtrando; o painel não amplia acesso.
- **R2:** a equipe nunca vê nem pede cotações, avisos, contas ou indicadores de caixa (visão do produto); a API não muda (403 em cotações e contas, avisos vazios).
- **R3:** "hoje", "amanhã", vencidas, totais e saldo usam as mesmas funções da 008 e da 006 (sem segunda regra de soma); valores em centavos inteiros.
- **R4:** a tela não grava nada.

## Interface

- **Referência:** protótipo, tela "Painel", sem os itens de agente, sem os blocos de Instagram e de agentes e sem o botão "Novo"; os dados dele são exemplos.
- **Ações principais:** abrir a origem de cada item e de cada indicador; "Ver mais"; "Ver a semana"; "Tentar de novo".
- **Vazio, carregando e erro:** "Nada pede decisão agora", "Nada na agenda de hoje", "Carregando..."; erro por bloco como acima.
- **No celular:** blocos empilhados (Precisa de você, Hoje, indicadores em grade de duas colunas, projetos), sem rolagem horizontal.

## Como saber que ficou certo

- **C1:** com dados de exemplo, "Precisa de você" lista e ordena os cinco tipos, limita a 8 e cada ação leva à origem certa (US1).
- **C2:** "Hoje" mostra compromissos por horário, prazos e orçamentos do dia (US2).
- **C3:** os indicadores batem com as telas de origem; o saldo de janeiro de 2027 do protótipo (20.330) é reproduzido em teste com relógio fixo (US3).
- **C4:** equipe não vê itens de cotação, de caixa nem indicadores de caixa, e nenhuma chamada a `/api/cotacoes`, `/api/avisos` ou `/api/contas` sai da tela; a API segue como está: 403 em cotações e contas, e `/api/avisos` com 200 e lista vazia (US4, R2).
- **C5:** entrar e `/` levam a `/painel`; menu com "Painel" primeiro; falha de uma API só afeta o bloco dela (US5, bordas).
- **C6:** `./mvnw verify` e `npm run test` passam; prints em `screenshots/`, no computador e no celular; o CI do PR fica verde.
