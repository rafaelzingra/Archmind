# Grill: 006 - Tarefas e planner

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** a 003 está entregue (✅ na visão do produto): tabela `projeto` (V3) e o `Projeto` com id e nome, usados no vínculo opcional. A 002 também: sessão, papéis e a área "Tarefas" ("Em breve", dos dois papéis) em `areas.ts`. Esta feature troca o "Em breve" pela tela real.
- **Insumos externos:** nenhum. Os dados do protótipo são exemplos; as tarefas reais a arquiteta cadastra pelo sistema.

## Perguntas

### Q1 - Como a tarefa se liga ao dia?

- **A (recomendada):** um campo de dia (data) opcional. O planner é só outra visão desse campo, o que garante "lista e planner mostram as mesmas tarefas".
- **B:** tarefas na lista e uma tabela à parte de "planejamento" por semana.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (duas fontes para sincronizar, contra a decisão da visão).

### Q2 - A semana tem cinco ou sete dias?

- **A (recomendada):** sete (segunda a domingo). Tarefa com data de sábado ou domingo continua visível.
- **B:** cinco, como no protótipo; fim de semana some do planner.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (tarefa existiria na lista e não no planner).

### Q3 - O planner navega por semanas?

- **A (recomendada):** semana atual com "anterior", "próxima" e "Hoje". Sem isso, tarefa de outra semana só seria alcançada pela lista.
- **B:** só a semana atual.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B.

### Q4 - Como mover a tarefa de dia no planner?

- **A (recomendada):** seletor no cartão, como no protótipo; funciona no celular e no teste, sem arrastar.
- **B:** arrastar e soltar.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (mais código e ruim no celular; pode vir depois).

### Q5 - Editar e excluir entram?

- **A (recomendada):** excluir entra; editar título e projeto não. O protótipo não mostra edição, e tarefa errada se exclui e recria. Sem excluir, a lista só cresce.
- **B:** nenhum dos dois.
- **C:** editar e excluir.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B, C (feature maior; título errado se resolve recriando).

### Q6 - De quem é a tarefa?

- **A (recomendada):** do escritório, vista por titular e equipe; sem responsável. Atribuir pessoa não é pedido.
- **B:** pessoal de quem criou.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (a visão trata o escritório como unidade e o painel 009 mostra "o que fazer" ao escritório).

### Q7 - Quem decide "hoje"?

- **A (recomendada):** o navegador. O servidor devolve todas as tarefas e a tela agrupa; evita fuso no servidor (que roda em UTC).
- **B:** o servidor, com fuso fixo.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (fuso fixo errado para quem viaja ou para o CI).

## Riscos

- **K1:** a lista completa vem numa chamada só, inclusive as concluídas antigas. Tratado: volume de um escritório pequeno é baixo; paginar ou arquivar concluídas vira feature se pesar.
- **K2:** a migration usa o próximo número livre no Flyway (hoje `V4`); se outra feature entrar antes, renumera na integração.
