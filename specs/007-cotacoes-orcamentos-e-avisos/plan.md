# Plan: 007 - Cotações, orçamentos e avisos

- **Ordem:** banco e API de cotações (incluindo o aceite que cria o projeto); avisos e o campo `orcamentos` da agenda; tela Cotações; sino de avisos e cartão na Agenda.
- **Integração:** reaproveita cliente e projeto da 003 (extraindo a criação para um serviço, sem mudar o contrato) e estende `GET /api/agenda` da 005 só com um campo novo. A rota `/cotacoes` da 002 passa a ter tela real e segue só do titular. A 022 vai criar pedidos com canal e `idExterno` pela mesma API. Contrato em [Solutions](solutions.md).
- **Riscos técnicos:** aceite pela metade (transação única, K2 do Grill); duas ações no mesmo pedido (checagem da situação, K1); extrair a criação de projeto sem quebrar os testes da 003; número da migration disputado com a 006 (usar o próximo livre); data de "hoje" e fuso (relógio injetado).
- **Validação:** `docker compose up --build`, entrar como titular, registrar um pedido e vê-lo no sino, definir prazo, marcar enviado, aceitar e abrir o projeto; ver o prazo na Agenda; entrar como equipe e confirmar que nada aparece; `./mvnw verify` e `npm run test`; PR com CI verde.
