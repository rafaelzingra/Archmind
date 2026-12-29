# Spec: 030 - Painel igual ao protótipo

**Branch:** `spec/030-painel-igual-ao-prototipo` · **Data:** 2026-12-28 · **Origem:** Feature 030 da visão do produto

## Contexto e limites

O painel já tem os quatro blocos, mas ocupa outra largura, usa outros textos nos indicadores, mostra o "Hoje" sem o local e lista os projetos em cartões. O objetivo é deixar a tela como `painel.png` e `celular-painel.png`, e fazer "Precisa de você" e o painel do sino mostrarem a mesma lista na mesma ordem.

**Fora de escopo:** novos avisos de agentes (o item "Agente terminou" que já existe fica como está) e indicadores de Instagram. Nenhum dado, tabela ou rota nova na API.

**Decisões:** as do roadmap e as do [Grill](grill.md).

## Histórias

### US1 - Mesma lista no painel e no sino (P1)

Como arquiteta, quero ver as mesmas pendências, na mesma ordem, no painel e no sino, para não achar que uma lista esconde algo.

1. **Dado** o titular, **então** "Precisa de você" e o painel do sino têm os mesmos itens, na mesma ordem, e o número no sino é o total dessa lista (R1).
2. **Dado** conta em atraso, **então** o título usa o nome da conta (campo `nome` da 029): "Parcela de Renata Prado em atraso" (a receber) ou "Luz do escritório a pagar em atraso" (a pagar), com "Venceu em 10 jan · R$ 6.200".
3. **Dado** a equipe (sem titular), **então** a lista tem as tarefas atrasadas e os trabalhos de agente prontos (o Estúdio é aberto a todos os papéis), no painel e no sino.

### US2 - Hoje com hora e local (P1)

1. **Dado** compromisso de hoje, **então** a linha mostra a hora, o título e, embaixo, o local; sem local, o nome do projeto; sem nenhum dos dois, só o título.
2. **Dado** os prazos e orçamentos do dia, **então** continuam na lista, como hoje.

### US3 - Indicadores com os textos do protótipo (P1)

1. **Dado** o titular, **então** os quatro indicadores são: "Projetos ativos" (com "N em obra"), "Orçamentos a enviar" (com "N pedidos novos"), "A receber em <mês atual>" e "Saldo previsto do mês".
2. **Dado** "A receber em janeiro", **então** o complemento é "R$ X em atraso" ou, sem atraso, "Nada em atraso" (R2).
3. **Dado** "Saldo previsto do mês", **então** o complemento é "Contando os R$ X em atraso" ou, sem atraso no mês, "Se tudo for pago em dia" (R2).
4. **Dado** a equipe, **então** só aparece "Projetos ativos", como hoje.

### US4 - Projetos em andamento em linhas (P1)

1. **Dado** os projetos, **então** cada um é uma linha com o nome, a etapa com a faixa de progresso de cinco passos (feitos, atual e a fazer) e o próximo marco ("Entrega 29 jan" ou "Sem prazo definido"); a linha abre o projeto (R3).
2. **Dado** o título "Projetos em andamento", **então** "Ver todos" continua à direita; vazio mostra "Nenhum projeto em andamento".

### US5 - Largura e celular (P2)

1. **Dado** o computador, **então** o conteúdo do painel tem 1240 px de largura (como o protótipo), com "Precisa de você" e "Hoje" lado a lado e os indicadores em quatro colunas.
2. **Dado** o celular, **então** os blocos ficam em coluna única, a ação de cada pendência abaixo do texto, sem rolagem horizontal, como `celular-painel.png`.

### Casos de borda

- Falha de uma fonte: só o bloco dela mostra a mensagem com "Tentar de novo", como hoje; a lista incompleta continua avisando.
- Mais de 8 pendências: o painel mostra 8 e "Ver mais N"; o sino mostra todas (como hoje).
- Mais de 5 projetos: mostra os 5 de prazo mais próximo, sem prazo por último (como hoje).

## Regras

- **R1:** a lista é a de `itensPrecisaDeVoce`, com os trabalhos de agente prontos incluídos nos dois lugares; a ordem é a do protótipo: orçamentos, contas em atraso, tarefas atrasadas, pedidos novos e agentes.
- **R2:** "em atraso" é conta a receber não baixada e vencida antes de hoje. No indicador "A receber" conta todos os meses; no "Saldo", só as do mês, que são as que o saldo já soma. Nenhum total muda de valor.
- **R3:** a faixa e o marco usam `situacaoEtapa` e `marcoTexto`, as mesmas funções da tela do projeto.

## Interface

- **Referência:** protótipo, `painel.png` e `celular-painel.png` (em `docs/prototipo/`).
- **Ações principais:** abrir a pendência, abrir compromisso, prazo e orçamento do "Hoje", abrir indicador, abrir projeto.
- **Vazio, carregando e erro:** como nos casos de borda e como hoje ("Nada esperando decisão. Bom momento para olhar os projetos.", "Nada na agenda de hoje").
- **No celular:** US5.

## Como saber que ficou certo

- **C1:** com os mesmos dados, o painel e a lateral do sino listam os mesmos itens na mesma ordem, incluindo "Agente terminou"; o número do sino é o total.
- **C1b:** a equipe vê tarefas e "Agente terminou" nos dois lugares, sem chamar contas, avisos ou cotações.
- **C2:** conta em atraso aparece com o `nome` da conta e o valor.
- **C3:** "Hoje" mostra hora, título e local (ou projeto).
- **C4:** os quatro indicadores com os textos da US3, incluindo "Nada em atraso" e "Se tudo for pago em dia" quando não há atraso.
- **C5:** cada projeto é uma linha com etapa, cinco passos da faixa e próximo marco, e abre o projeto.
- **C6:** asserções do Playwright. Computador: conteúdo com 1240 px, "Precisa de você" e "Hoje" lado a lado, quatro indicadores em linha. Celular: coluna única, sem rolagem horizontal, ação de cada pendência visível e clicável. A comparação visual com os dois prints é validação manual.
