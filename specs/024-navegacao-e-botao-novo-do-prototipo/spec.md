# Spec: 024 - Navegação e botão Novo do protótipo

**Branch:** `spec/024-navegacao-e-botao-novo-do-prototipo` · **Data:** 2026-12-28 · **Origem:** Feature 024 da visão do produto

## Contexto e limites

Hoje o menu tem "Notas fiscais" e outra ordem, a barra do topo só tem o sino (só do titular), e cada tela cria seus itens do seu jeito (formulário próprio em Tarefas, Cotações, Financeiro e Agenda). O objetivo é deixar o menu, o topo e a criação como no protótipo aprovado, com um único "Novo".

**Fora de escopo:** mudar o conteúdo das telas; tela Estúdio (o menu e a barra do celular só a incluem quando ela existir); "Novo projeto" na lista de Projetos (continua, por decisão da 025).

**Decisões:** as do roadmap (Notas fiscais sai do menu; Equipe só com o login ligado; janelas fecham com Esc, clique fora e "Fechar", e o foco volta ao ponto de origem; compromisso de "Novo" dura uma hora; dados que o formulário curto não pede são completados no item; o local do compromisso é gravado já aqui) e as do [Grill](grill.md).

## Histórias

### US1 - Menu e barra do topo (P1)

Como arquiteta, quero o menu e a barra do topo como no protótipo, para me orientar como já aprovei.

1. **Dado** o titular no computador, **quando** abre qualquer tela, **então** o menu mostra Painel, Agenda, Tarefas, Cotações, Projetos, Financeiro e Instagram, nessa ordem, sem "Notas fiscais"; Equipe vem por último e só com o login ligado.
2. **Dado** pedidos novos e orçamentos a enviar, **quando** vê o menu, **então** "Cotações" mostra o contador (pedidos `NOVO` mais orçamentos `A_ENVIAR`); com zero, não mostra contador.
3. **Dado** qualquer tela, **então** o topo mostra o nome da área atual, o botão "Novo" e o sino com a contagem.
4. **Dado** a equipe, **então** o menu só tem Painel, Agenda, Tarefas e Projetos, e o "Novo" só oferece tarefa e compromisso.
5. **Dado** o celular, **então** a barra inferior tem Painel, Agenda, Projetos e "Mais"; Tarefas, Cotações, Financeiro, Instagram (e Equipe, quando aparece) ficam dentro de "Mais". "Mais" fica marcado quando a tela atual é uma delas.

### US2 - Novo em qualquer tela (P1)

Como arquiteta, quero o mesmo formulário "Novo" em toda tela, para criar sem pensar em onde estou.

1. **Dado** qualquer tela, **quando** clica em "Novo", **então** abre a janela "Novo" com "O que é": Tarefa, Compromisso, Pedido de cotação ou Conta a pagar ou receber, já na opção da tela (Agenda: compromisso; Cotações: pedido; Financeiro: conta; outras: tarefa).
2. **Dado** um projeto aberto (`/projetos/:id`), **quando** abre "Novo", **então** o projeto vem escolhido (nas opções que pedem projeto).
3. **Dado** o formulário válido, **quando** salva, **então** a janela fecha, ela vai para a tela do item e vê "Salvo" por alguns segundos.
4. **Dado** que o formulário curto não pede tudo, **então** o item nasce com os dados completados por R3 e R4.

### US3 - Janelas que se comportam igual (P1)

Como arquiteta, quero fechar qualquer janela do mesmo jeito, para não ficar presa.

1. **Dado** "Novo" ou avisos abertos, **quando** aperta Esc, clica fora ou usa "Fechar", **então** fecha, e o foco volta ao botão que abriu.
2. **Dado** a janela aberta, **então** o foco entra nela e Tab não sai dela.

### US4 - Sino e lateral de avisos (P2)

Como arquiteta, quero ver pelo sino tudo o que precisa de mim, para agir de qualquer tela.

1. **Dado** pendências, **quando** clica no sino, **então** abre uma lateral com as mesmas pendências, na mesma ordem e com o mesmo texto, de "Precisa de você" do painel (título, quando, detalhe e o botão de cada uma, que leva ao item e fecha a lateral).
2. **Dado** nenhuma pendência, **então** a lateral diz "Nada pede decisão agora" e o sino fica sem contagem.
3. **Dado** que ela salvou algo ou voltou à aba, **então** a contagem do sino e o contador de Cotações atualizam sem recarregar a página.

### Casos de borda

- Campo obrigatório vazio ou inválido: o erro aparece no campo, a janela continua aberta e nada é criado.
- Falha do servidor ao salvar: mensagem geral na janela, dados preservados, janela aberta.
- Lista de projetos não carregou: o formulário abre, sem escolher projeto, com aviso "Não foi possível carregar os projetos"; salvar sem projeto continua possível.
- Tela atual sem opção para o papel (equipe em Cotações não existe): usa tarefa.
- Rota `/notas-fiscais` cai no painel, como qualquer rota desconhecida.
- Falha ao calcular pendências: o sino mostra o que carregou; sem nada carregado, abre com "Não foi possível carregar" e "Tentar de novo".

## Regras

- **R1:** o menu vem de uma só lista (`areas.ts`) com ordem, papel e posição no celular (barra ou "Mais").
- **R2:** "O que é" para a equipe só tem Tarefa e Compromisso; Pedido de cotação e Conta são do titular.
- **R3:** campos de cada tipo:
  - Tarefa: título (obrigatório), dia (padrão hoje, pode limpar), projeto (opcional).
  - Compromisso: com quem ou sobre o quê (obrigatório), dia (padrão hoje), hora (padrão 09:00), tipo (Reunião ou Visita), local (opcional, até 120 caracteres), projeto (opcional). Dura uma hora; passando da meia-noite, termina às 23:59.
  - Pedido de cotação: só o nome de quem pediu (obrigatório). Nasce com título "Pedido registrado à mão", descrição "Complete os dados do pedido quando falar com a pessoa." e canal Outro.
  - Conta: de quem ou para quem (vai para a descrição), tipo (a receber ou a pagar), valor em reais, vence em (padrão hoje), projeto (opcional) e repetição (única, parcelada ou todo mês, com quantidade), como já existe.
- **R4:** o item criado segue as regras das telas e APIs de origem (003, 005, 006, 007, 008); o formulário não cria regra nova de negócio.
- **R5:** destino depois de salvar: tarefa em `/tarefas`; compromisso na semana dele na Agenda; pedido em `/cotacoes/:id`; conta no mês e na aba dela no Financeiro. "Salvo" some sozinho em cerca de 3 segundos e não bloqueia a tela.
- **R6:** a contagem do sino é o número de pendências da lista da lateral (sem o corte de 8 do painel). O contador de Cotações vem das cotações. Atualizam a cada 15 s com a aba visível, ao voltar à aba e depois de salvar pelo "Novo".
- **R7:** as telas deixam de ter formulário e botão próprios de criação de tarefa, compromisso, pedido e conta. Ficam o campo rápido de tarefa para hoje e "Novo projeto".

## Interface

- **Referência:** protótipo, `novo.png`, menu e topo de todas as imagens, e `celular-*` (em `docs/prototipo/`).
- **Ações principais:** Novo, sino, Salvar, Cancelar, Fechar, ir ao item pela pendência.
- **Vazio, carregando e erro:** como nos casos de borda; a lateral mostra "Carregando..." na primeira carga.
- **No celular:** topo com nome da área, "Novo" e sino; a janela "Novo" ocupa a largura da tela e a lateral de avisos abre em tela cheia; barra inferior como na US1.5.

## Como saber que ficou certo

- **C1:** o menu do titular tem os itens da US1.1 na ordem, sem "Notas fiscais", e o da equipe e o do login desligado seguem US1.4 e a Equipe (só com login).
- **C2:** o contador de Cotações é a soma de `NOVO` e `A_ENVIAR` e some em zero.
- **C3:** de cada tela, "Novo" abre já na opção da US2.1; em `/projetos/:id` o projeto vem escolhido.
- **C4:** cada um dos quatro tipos é salvo com os dados da R3, a tela do item abre (R5) e "Salvo" aparece; o compromisso dura uma hora e o local é gravado e devolvido pela API.
- **C5:** Esc, clique fora e "Fechar" fecham "Novo" e avisos, e o foco volta ao botão de origem.
- **C6:** a lateral do sino lista as mesmas pendências do painel, com o botão de cada uma; a contagem bate.
- **C7:** no celular a barra tem Painel, Agenda, Projetos e Mais, com o resto dentro de Mais.
- **C8:** a equipe não vê Pedido nem Conta no "Novo" e não chama `/api/cotacoes`, `/api/contas` nem `/api/avisos`.
- **C9:** nenhuma tela mantém botão ou formulário próprio de criação de tarefa, compromisso, pedido ou conta.
