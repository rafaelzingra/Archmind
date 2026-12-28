# Plan: 004 - Arquivos do projeto em tempo real

- **Ordem:** armazenamento no compose e envio/listagem/link no servidor; depois a aba "Arquivos" na tela (lista, envio, abrir e baixar); por fim a atualização automática, que só consulta a lista já pronta.
- **Integração:** reaproveita `projeto.id` e a página da 003 e a sessão da 002; o servidor filtra por escritório e nunca expõe o armazenamento. Contrato em [Solutions](solutions.md). A 010 troca o endpoint pelo S3 real sem mudar o código (só variáveis).
- **Riscos técnicos:** conteúdo ativo servido como imagem (K2); links apontando para host inalcançável pelo navegador (K1); versões em corrida (K3); a imagem do armazenamento exigir ajuste de comando (Solutions, mantendo a versão).
- **Validação:** `docker compose up --build`, entrar, enviar PDF, imagem e um DWG, reenviar um nome e ver a v2, abrir em duas janelas e ver a mudança em até 10 s; `./mvnw verify` e `npm run test`; PR com CI verde.
