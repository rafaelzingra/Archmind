# Plan: 001 - Base do projeto

- **Ordem:** servidor primeiro (define a saúde e o banco), depois tela (consome a saúde), depois compose (junta tudo) e README. O CI é conferido no PR.
- **Integração:** a tela chama `/api/saude` pelo proxy do Vite; o servidor fala com o `db` pelo nome do serviço no compose. Contrato em [Solutions](solutions.md).
- **Riscos técnicos:** nomes de scripts divergentes do CI (K1), conferidos contra `ci.yml`; Spotless ausente (K3), configurado no `pom.xml`; Docker indisponível no ambiente do agente, caso em que o teste do servidor é conferido no CI (o teste da tela não precisa de Docker).
- **Validação:** clone limpo, `docker compose up --build`, abrir a tela e ver "ok"; derrubar o `db` e ver 503; rodar `./mvnw verify` e `npm run test` (este sem a pilha no ar); PR com CI verde.
