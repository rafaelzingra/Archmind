# Grill: 024 - Navegação e botão Novo do protótipo

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 009 (painel e "Precisa de você", entregue) e 023 (uso local sem login, entregue). Reaproveita 003 a 008 (APIs de projeto, agenda, tarefa, cotação e conta, entregues).
- **Insumos externos:** nenhum.

## Perguntas

### Q1 - O que acontece com os botões e formulários próprios de cada tela?

- **A (recomendada):** saem; "Novo" é o único jeito, como no protótipo. Fica o campo rápido de tarefa e "Novo projeto".
- **B:** ficam junto do "Novo".
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (dois caminhos para a mesma coisa, contra o objetivo da feature).

### Q2 - O formulário curto perde o parcelamento da conta?

- **A (recomendada):** não; a conta mantém "Repetição" (única, parcelada, todo mês), recolhida no padrão "única", para não perder o que a 008 entregou.
- **B:** conta só única, e o parcelamento some.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (regressão da 008).

### Q3 - Como o formulário curto de pedido de cotação cria o pedido?

- **A (recomendada):** só o nome; título "Pedido registrado à mão", descrição de lembrete e canal Outro, usando a API atual.
- **B:** pedir também título e canal.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (formulário mais longo que o do protótipo).

### Q4 - De onde vêm as pendências do sino?

- **A (recomendada):** da mesma função do painel (`itensPrecisaDeVoce`), com `/api/avisos`, cotações, contas e tarefas (titular) ou só tarefas (equipe). O sino passa a existir também para a equipe.
- **B:** manter `/api/avisos` só para o titular e montar outra lista.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (duas listas que podem divergir; o roadmap pede "igual à lista Precisa de você").

### Q5 - Onde fica o local do compromisso?

- **A (recomendada):** coluna opcional `local` em `compromisso` (até 120), aceita no POST e no PUT e devolvida na leitura. A tela do compromisso não muda; ao editar, o local atual é preservado.
- **B:** guardar o local dentro do título.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (suja o título; a 026 precisa do campo).

### Q6 - Tipo do compromisso no "Novo" ("Reunião" e "Obra" no protótipo)?

- **A (recomendada):** os tipos atuais, Reunião e Visita; a 026 troca os rótulos.
- **B:** criar o tipo Obra agora.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (é escopo da 026).

### Q7 - Quais os padrões do formulário curto?

- **A (recomendada):** tarefa com dia hoje (pode limpar); compromisso hoje às 09:00, tipo Reunião; conta vence hoje e repetição única; "hoje" é o dia do relógio do navegador. Em `/agenda`, o dia padrão do compromisso é hoje.
- **B:** deixar dia e hora em branco e obrigar a preencher.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (formulário mais lento que o do protótipo).

## Riscos

- **K1:** testes Playwright atuais usam os formulários e botões que saem. Atualizar na mesma task que remove cada um, sem enfraquecer o que verificam.
- **K2:** `/api/cotacoes` e `/api/contas` a cada 15 s para o sino e o contador. É uso local e leve; se pesar, aumentar o intervalo.
- **K3:** migration: o número é o próximo livre depois de trazer a `develop` (ver "Armadilhas" em `docs/arquitetura.md`).
