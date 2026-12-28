# Plan: 005 - Agenda de reuniões e prazos

- **Ordem:** banco e API no servidor (compromissos, agenda da semana com prazos, mudança de dia); depois a semana na tela, só leitura com prazos; depois criar, abrir, editar e excluir; por fim o arrastar, que reaproveita o `PATCH` e o campo de data.
- **Integração:** a tela usa o escritório da sessão sem enviá-lo; o servidor filtra tudo. A rota `/agenda` da 002 passa a ter tela real e continua protegida pelo mapa de áreas. Os prazos usam a tabela `projeto` da 003 sem alterá-la. Contrato em [Solutions](solutions.md). A 007 vai ligar prazos de orçamento à agenda e pode reaproveitar `compromisso`.
- **Riscos técnicos:** arrastar só com mouse (campo de data como alternativa, K1 do Grill); tela fora de sincronia ao falhar o `PATCH` (K2); vazamento entre escritórios (teste com dois escritórios); número da migration disputado com a 004 (usar o próximo livre).
- **Validação:** `docker compose up --build`, entrar, criar compromisso com e sem projeto, ver o prazo de um projeto na semana, arrastar para outro dia e conferir o horário, mudar o dia no celular; `./mvnw verify` e `npm run test`; PR com CI verde.
