# Plan: 006 - Tarefas e planner

- **Ordem:** banco e API no servidor; depois a tela com a visão "Lista" (que já traz carregamento, adicionar, concluir e excluir); por fim o planner, que reaproveita os dados e o estado da lista.
- **Integração:** a tela usa o escritório da sessão sem enviá-lo; o servidor filtra todas as consultas. A rota `/tarefas` da 002 passa a ter tela real e continua protegida pelo mapa de áreas. O vínculo com projeto usa `projeto.id` da 003. O painel (009) vai ler essas tarefas. Contrato em [Solutions](solutions.md).
- **Riscos técnicos:** "hoje" e semana calculados no navegador, com risco de erro de fuso nas datas (usar datas locais, testar com relógio fixo); vazamento entre escritórios (teste com dois escritórios); lista e planner divergirem (uma só fonte de estado).
- **Validação:** `docker compose up --build`, entrar, criar tarefas com e sem projeto, concluir, mover no planner, navegar semanas, conferir lista e planner no computador e no celular; `./mvnw verify` e `npm run test`; PR com CI verde.
