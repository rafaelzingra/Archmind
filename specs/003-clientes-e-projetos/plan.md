# Plan: 003 - Clientes e projetos

- **Ordem:** banco e API no servidor (cliente, projeto, avanço); depois a lista com o formulário; por fim a página do projeto com o avanço, que reaproveita o `Projeto` da lista.
- **Integração:** a tela usa o escritório da sessão sem enviá-lo; o servidor filtra todas as consultas. A rota `/projetos` da 002 passa a ter tela real e continua protegida pelo mapa de áreas. Contrato em [Solutions](solutions.md). As features 004 e 005 vão ligar arquivos e prazos ao `projeto.id`.
- **Riscos técnicos:** avanço duplo (update condicional); vazamento entre escritórios (teste com dois escritórios); suposição das etapas (K2 do Grill).
- **Validação:** `docker compose up --build`, entrar, criar projeto com cliente novo e outro com cliente existente, avançar até Obra, conferir lista e página no computador e no celular; `./mvnw verify` e `npm run test`; PR com CI verde.
