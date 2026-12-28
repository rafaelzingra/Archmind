# Grill: 032 - Instagram com números informados à mão

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 006 (a tarefa de gravação) e 024 (navegação, janela comum, "Salvo", área Instagram só do titular), entregues. Nada pendente.
- **Insumos externos:** nenhum. Sem conta do Instagram (018) e sem agente (019).

## Perguntas

### Q1 - Como guardar os números da conta?

- **A (recomendada):** uma linha por semana (visualizações, seguidores, interações, visitas) com a origem (`MANUAL`); a 018 grava a mesma tabela com outra origem.
- **B:** um lançamento por dia.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (o protótipo só mostra semanas; dia é digitação demais).

### Q2 - Todos os quatro números da semana são obrigatórios?

- **A (recomendada):** opcionais, ao menos um; vazio = não informado e a tela mostra "-".
- **B:** os quatro obrigatórios.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (ela pode não ter visitas ao perfil à mão e inventaria zero).

### Q3 - As publicações têm quais dados?

- **A (recomendada):** título, formato (Vídeo, Carrossel, Foto), data e visualizações; "o que mais funcionou" são as três mais vistas.
- **B:** também curtidas e comentários.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (o protótipo só mostra visualizações).

### Q4 - O texto de análise do protótipo ("o vídeo teve o dobro...")?

- **A (recomendada):** não entra; seria texto inventado, e a análise é da 019.
- **B:** frase calculada entre o primeiro e o segundo da lista.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (regra extra sem pedido do roadmap).

### Q5 - Onde nasce a tarefa de gravação?

- **A (recomendada):** no servidor, em uma só operação que cria a tarefa e grava o vínculo no roteiro (trava a linha, sem duplicar).
- **B:** a tela chama `POST /api/tarefas` e depois marca o roteiro.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (duas chamadas podem deixar tarefa sem vínculo; "Está nas suas tarefas" precisa persistir).

### Q6 - Editar publicação ou roteiro salvo?

- **A (recomendada):** só apagar e criar de novo; a semana, por ser upsert, pode ser corrigida.
- **B:** edição completa.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (o roadmap pede formulários curtos de informar; edição é outra tela).

### Q7 - Roteiro e a tarefa ao apagar?

- **A (recomendada):** apagar o roteiro não apaga a tarefa criada; apagar a tarefa solta o vínculo e o botão volta.
- **B:** apagar o roteiro apaga a tarefa.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (apagaria trabalho que ela pode ter feito ou editado em Tarefas).

## Riscos

- **K1:** a semana é calculada no servidor com o relógio injetado (`Clock`); testar a virada de semana e a próxima sexta (dia de sexta e fim de semana).
- **K2:** `acesso.spec.ts` já exige a rota `/instagram` do titular; a tela nova substitui o espaço reservado sem quebrar esse teste.
- **K3:** o número da migration depende da `develop` e das `feat/*` abertas (hoje a 029 usa V14).
