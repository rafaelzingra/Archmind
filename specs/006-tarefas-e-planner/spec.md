# Spec: 006 - Tarefas e planner

**Branch:** `spec/006-tarefas-e-planner` · **Data:** 2026-12-28 · **Origem:** Feature 006 da visão do produto

## Contexto e limites

O que precisa ser feito fica na memória ou no papel. Esta feature cria a lista de tarefas, com ou sem projeto, e o planner, em que a arquiteta distribui as tarefas pelos dias da semana. Quem usa: titular e equipe (Tarefas é área dos dois papéis, feature 002). Depende da 003, já entregue (projetos).

**Fora de escopo:** dependência entre tarefas; gráfico de Gantt; controle de horas; editar o título ou o projeto de uma tarefa; tarefa repetida; atribuir a outra pessoa; busca e filtros; avisos (007).

**Decisões:** lista e planner mostram as mesmas tarefas (visão do produto): são duas formas de ver os mesmos registros, e mudar o dia ou concluir numa delas aparece na outra. Do Grill: a tarefa tem título, projeto opcional, dia opcional e estado aberta ou concluída; a semana vai de segunda a domingo; as tarefas são do escritório, visíveis a todos os usuários dele.

## Histórias

### US1 - Anotar uma tarefa (P1)

Como arquiteta, quero anotar uma tarefa em segundos, para não depender da memória.

1. **Dado** a tela "Tarefas", **quando** escrevo um título no campo e clico em "Adicionar", **então** a tarefa nasce aberta, para hoje, sem projeto, e aparece em "Hoje".
2. **Dado** o botão "Novo", **quando** informo título, projeto (opcional, entre os projetos do escritório) e dia (opcional), **então** a tarefa é criada com esses dados; sem dia, vai para "Sem dia".
3. **Dado** título vazio ou só com espaços, **quando** envio, **então** vejo o erro ao lado do campo e nada é salvo.

### US2 - Acompanhar a lista (P1)

Como usuária, quero ver a lista de afazeres separada por prazo, para saber o que fazer primeiro.

1. **Dado** tarefas cadastradas, **quando** abro "Tarefas" na visão "Lista", **então** vejo o título "N tarefas abertas" e os grupos, nesta ordem: Atrasadas, Hoje, Resto da semana, Mais adiante, Sem dia, Concluídas. Grupo sem tarefa não aparece. Cada tarefa mostra o título e o nome do projeto (ou "Escritório", se não tiver).
2. **Dado** uma tarefa aberta, **quando** marco a caixa, **então** ela fica concluída (título riscado) e sai da contagem de abertas; desmarcar a reabre.
3. **Dado** uma tarefa concluída de dia anterior a hoje, **quando** vejo a lista, **então** ela aparece em "Concluídas" e não em "Atrasadas".
4. **Dado** nenhuma tarefa, **quando** abro "Tarefas", **então** vejo "Nenhuma tarefa ainda" e o campo de adicionar.

### US3 - Distribuir pelo planner (P1)

Como usuária, quero um planner da semana, para decidir em que dia cada tarefa será feita.

1. **Dado** a visão "Planner da semana", **quando** abro, **então** vejo a semana de hoje, de segunda a domingo, com uma coluna por dia (o dia de hoje destacado), mais a coluna "Sem dia", cada uma com seus cartões de tarefa (título, projeto, caixa de concluir).
2. **Dado** um cartão, **quando** escolho outro dia no seletor dele (os dias da semana mostrada ou "Sem dia"), **então** a tarefa muda de coluna e, ao voltar para a "Lista", está no grupo certo.
3. **Dado** o planner, **quando** uso "Semana anterior" ou "Próxima semana", **então** vejo as tarefas daquela semana; "Sem dia" aparece em todas as semanas e "Hoje" volta à semana atual.
4. **Dado** um dia sem tarefas, **quando** vejo a coluna, **então** vejo "Nenhuma tarefa".
5. **Dado** uma tarefa atrasada e aberta, **quando** vejo o planner, **então** ela está na coluna do dia dela, marcada como atrasada.

### US4 - Tirar uma tarefa da lista (P2)

Como usuária, quero excluir uma tarefa anotada por engano, para a lista não acumular lixo.

1. **Dado** uma tarefa, **quando** clico em "Excluir" e confirmo, **então** ela some da lista e do planner.

### Casos de borda

- Título sem espaços nas pontas; títulos repetidos são permitidos.
- Dia no passado é aceito ao criar ou mover (tarefa que já devia ter sido feita).
- Concluir ou excluir tarefa que outra pessoa já excluiu: vejo "Tarefa não encontrada" e a lista atualiza.
- Mover uma tarefa mantém o estado dela (aberta ou concluída).
- "Hoje" é o dia do navegador de quem usa.

## Regras

- **R1:** toda tarefa pertence ao escritório da sessão; o escritório nunca vem de campo da tela, e o projeto de uma tarefa tem de ser do mesmo escritório (`docs/arquitetura.md`).
- **R2:** lista e planner leem a mesma fonte; nenhum dos dois guarda cópia do estado.
- **R3:** título até 200 caracteres; dia é uma data ou ausente.
- **R4:** `docs/visao-do-produto.md` e `metodo/` não mudam nesta feature.

## Interface

- **Referência:** protótipo navegável, tela "Tarefas" (visões "Lista" e "Planner da semana"); os dados dele são exemplos. Diferenças deliberadas: o planner mostra sete dias (o protótipo, cinco), para tarefa de fim de semana não sumir.
- **Ações principais:** adicionar, concluir, mover de dia, trocar de visão, trocar de semana, excluir.
- **Vazio, carregando e erro:** "Nenhuma tarefa ainda"; "Carregando..."; erro de campo ao lado do campo; falha do servidor em "Algo deu errado. Tente de novo".
- **No celular:** grupos da lista em cartões; no planner, os dias empilhados em coluna única; sem rolagem horizontal.

## Como saber que ficou certo

- **C1:** criar (atalho e formulário, com e sem projeto e dia), listar, concluir, reabrir e excluir funcionam (US1, US2, US4).
- **C2:** mudar o dia no planner reflete na lista e vice-versa; semanas navegam; "Sem dia" persiste (US3, R2).
- **C3:** sem sessão, 401; tarefa ou projeto de outro escritório retorna 404 e não aparece (R1).
- **C4:** testes do servidor (`./mvnw verify`) e da tela (`npm run test`) passam; prints da lista e do planner, no computador e no celular, em `screenshots/` (US2, US3).
- **C5:** o CI do PR fica verde.
