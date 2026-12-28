# Spec: 027 - Tarefas e planner iguais ao protótipo

**Branch:** `spec/027-tarefas-e-planner-iguais-ao-prototipo` · **Data:** 2026-12-28 · **Origem:** Feature 027 da visão do produto

## Contexto e limites

A lista e o planner da 006 têm grupos próprios ("Atrasadas", "Concluídas"), sete dias no planner e botões "Excluir" e "Atrasada" em cada tarefa. O objetivo é deixar as duas visões como no protótipo aprovado.

**Fora de escopo:** dependência entre tarefas; controle de horas; trocar o projeto de uma tarefa existente.

**Decisões:** as do roadmap (atrasadas ficam em "Hoje" com o dia em destaque; futuras em grupo no fim, só quando há; editar e excluir ao abrir a tarefa) e as do [Grill](grill.md).

## Histórias

### US1 - Lista (P1)

Como arquiteta, quero a lista como no protótipo, para ver o que fazer hoje.

1. **Dado** tarefas, **quando** abre a lista, **então** o título conta as abertas ("5 tarefas abertas", "1 tarefa aberta", "0 tarefas abertas") e logo abaixo há o campo "Escreva uma tarefa para hoje" com "Adicionar".
2. **Dado** a lista, **então** os grupos, nesta ordem, são "Hoje", "Resto da semana", "Sem dia" e, no fim, "Mais adiante"; grupo sem tarefa não aparece.
3. **Dado** tarefa atrasada (aberta, dia anterior a hoje), **então** aparece em "Hoje", com o dia ("Qua, 6 de janeiro") em destaque ao lado do projeto (R1).
4. **Dado** tarefa concluída, **então** continua no grupo do seu dia, riscada e com a caixa marcada, e não conta no título (R2).
5. **Dado** uma linha, **então** mostra caixa de concluir, título e projeto (ou "Escritório"); não há botão "Excluir" nem selo "Atrasada".
6. **Dado** o campo preenchido, **quando** adiciona, **então** a tarefa entra em "Hoje"; título vazio mostra o erro de sempre.

### US2 - Planner (P1)

1. **Dado** o planner, **então** uma única linha tem as colunas de segunda a sexta ("Segunda, 11") e "Sem dia", com a de hoje destacada e "Nenhuma tarefa" nas vazias.
2. **Dado** cada tarefa, **então** o cartão tem caixa de concluir, título, projeto (ou "Escritório") e a escolha do dia com "Segunda" a "Sexta" e "Sem dia"; sem botão "Excluir" nem selo "Atrasada".
3. **Dado** a escolha de outro dia, **então** a tarefa muda de coluna.
4. **Dado** tarefa de sábado, domingo ou de outra semana, **então** ela não aparece nas colunas, mas continua na lista (R3).
5. **Dado** a troca de semana, **então** "Anterior", "Hoje" e "Próxima" ficam discretos ao lado do título e seguem funcionando (URL `semana` como hoje).

### US3 - Abrir a tarefa (P1)

1. **Dado** uma tarefa (lista ou planner), **quando** clica no título, **então** abre uma janela (024) com título editável, dia (R5), projeto (só leitura), "Salvar", "Excluir tarefa" e "Fechar".
2. **Dado** o título ou o dia alterados, **quando** salva, **então** a janela fecha, a lista se reordena e aparece o aviso "Salvo" (024).
3. **Dado** "Excluir tarefa", **então** pede confirmação na própria janela ("Excluir a tarefa "<título>"?" com "Excluir" e "Cancelar"), exclui e fecha.
4. **Dado** a janela, **então** fecha como as da 024 (Esc, clique fora, "Fechar"); o foco volta ao título da tarefa se ele ainda existir e, se não (salvou com outro dia ou excluiu), vai ao campo "Escreva uma tarefa para hoje" na lista ou ao título da página no planner (R6).

### US4 - Celular (P2)

1. **Dado** o celular, **então** a lista segue a US1 e o planner vira uma coluna por dia (mesmos dias, mesma ordem), com a janela da US3 ao tocar no título.

### Casos de borda

- Falha ao carregar: mensagem geral. Sem tarefas: "Nenhuma tarefa ainda".
- Tarefa apagada em outra aba (concluir, mudar o dia, salvar ou excluir): "Tarefa não encontrada" e a lista recarrega. Outra falha: mensagem geral; a janela fica aberta com o erro.
- Título com mais de 200 caracteres ou vazio na janela: erro no campo, sem fechar.

## Regras

- **R1:** o dia em destaque da atrasada usa o formato "Qua, 6 de janeiro" na cor de alerta do protótipo; as demais não mostram dia na lista.
- **R2:** "abertas" é só o que não está concluído, em qualquer grupo.
- **R3:** a semana do planner é a da URL; tarefas fora de segunda a sexta dela não têm coluna.
- **R4:** concluir e mudar o dia continuam como na 006 (a tela atualiza com a resposta do servidor).
- **R5:** a escolha de dia da janela oferece "Sem dia", hoje, os dias úteis da semana corrente e os da semana da tarefa, sem repetir; assim a atrasada de semana passada pode ir para hoje ou esta semana.
- **R6:** o foco nunca se perde: vai ao destino da US3.4 quando o botão que abriu a janela sumiu.

## Interface

- **Referência:** protótipo, `tarefas.png` e `planner.png` (em `docs/prototipo/`).
- **Ações principais:** adicionar, concluir, escolher o dia, abrir a tarefa, trocar de visão e de semana.
- **Vazio, carregando e erro:** como nos casos de borda.
- **No celular:** US4.

## Como saber que ficou certo

- **C1:** título com a contagem certa e grupos "Hoje", "Resto da semana", "Sem dia" e "Mais adiante" (só quando há), sem "Atrasadas" nem "Concluídas".
- **C2:** atrasada em "Hoje" com o dia em destaque; concluída no grupo do dia, riscada, fora da contagem.
- **C3:** nenhuma linha ou cartão tem botão "Excluir" nem selo "Atrasada".
- **C4:** planner com cinco colunas de dias úteis mais "Sem dia" numa linha; escolha do dia move o cartão; tarefa de fim de semana ou de outra semana não tem coluna (R3).
- **C5:** a janela edita título e dia, exclui com confirmação, mostra "Salvo" e fecha por Esc, clique fora e "Fechar"; o foco volta ao título ou, se ele sumiu, ao destino da R6; oferece hoje e a semana corrente (R5), e a atrasada de semana passada pode ir para hoje.
- **C6:** erros 400, 404 e 500 tratados como nos casos de borda.
- **C7:** celular com lista e planner em coluna única, janela ao tocar.
