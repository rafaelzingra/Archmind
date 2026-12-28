# Solutions: 027 - Tarefas e planner iguais ao protótipo

## Decisão

Frontend, mais uma extensão pequena do PATCH de tarefa. Enquadra-se em `docs/arquitetura.md`; não precisa de ADR. Alternativa descartada: editar o projeto (Grill, Q1).

## Contrato de API

Usa `GET /api/tarefas`, `POST /api/tarefas` e `DELETE /api/tarefas/{id}` como estão (006). Muda só:

- `PATCH /api/tarefas/{id}` passa a aceitar também `titulo` (texto; após trim, 1 a 200 caracteres), sozinho ou com `dia` e `concluida`. Pelo menos um dos três é obrigatório; a mensagem do corpo vazio vira "Informe o título, o dia ou o estado da tarefa". Título inválido: 400 com `campos.titulo` = "Informe o título da tarefa (até 200 caracteres)". Id inexistente ou de outro escritório: 404. Resposta: a tarefa, como hoje.

## Dados

Sem migration.

## Segurança

Sem rota nova. Títulos e nomes de projeto são renderizados como texto. A consulta continua filtrada por `escritorio_id`; titular e equipe usam as tarefas como hoje.

## Componentes

- **`dadosTarefas.ts`:** `GRUPOS` vira `Hoje`, `Resto da semana`, `Sem dia`, `Mais adiante`; `grupoDe` ignora `concluida` e põe tarefa com dia anterior a hoje em "Hoje"; `diaDestaque(t)` devolve "Qua, 6 de janeiro" só para tarefa aberta atrasada; `rotuloAbertas` fica; `diasUteis(semana)` devolve segunda a sexta. `atrasada(t, hoje)` e o tipo `Tarefa` ficam inalterados (usados por `dadosPainel.ts`, `Painel.tsx`, `VisaoGeralProjeto.tsx` e `pendencias.tsx`).
- **`Tarefas.tsx`:** `Linha` perde "Excluir" e "Atrasada", ganha o título como botão que abre a janela e o dia em destaque; `Acoes` ganha `abrir(t)` e perde `excluir` direto; troca de semana ao lado do título; estado da tarefa aberta e do erro da janela.
- **`PlannerSemana.tsx`:** cinco colunas de dias úteis mais "Sem dia" numa linha (`grid` de seis); cartão sem "Excluir" e sem "Atrasada", com título que abre a janela; a escolha do dia tem "Segunda" a "Sexta" e "Sem dia".
- **`JanelaTarefa.tsx` (novo, usa `Janela`):** campo título, `<select>` de dia (R5: "Sem dia", hoje, dias úteis da semana corrente e da semana da tarefa, sem repetir), projeto em texto, "Salvar", "Excluir tarefa" (confirmação interna) e "Fechar"; após salvar, `Salvo` da 024. Foco (R6): a `Janela` só devolve o foco se o botão de origem ainda está no documento; quando some (salvou com outro dia, excluiu), `Tarefas.tsx` foca, após o fechamento, o campo "Escreva uma tarefa para hoje" na lista ou o `h1` (com `tabIndex={-1}`) no planner.
- **`estilo.css`:** planner em seis colunas, destaque do dia atrasado, tarefa riscada; celular em coluna única.
- **`Novo.tsx`:** sem mudança, só ajustar o teste se ele depender dos grupos antigos.

## Backend

`TarefaController.alterar`: aceita `titulo`, valida como em `criar` e faz `update tarefa set titulo = ?` junto com os demais campos.

## Testes

- **Backend:** `TarefasTest` cobre editar título (feliz, vazio, maior que 200, id de outro escritório 404) e corpo vazio.
- **Unidade (Playwright, sem navegador):** `grupoDe`, `diaDestaque`, `diasUteis`.
- **Tela (Playwright, `page.route`, relógio fixo):** C1 a C7, no computador e no celular; atualizar `tarefas.spec.ts` (K1). Prints em `screenshots/` por script temporário apagado depois, comparados com `tarefas.png` e `planner.png`.
