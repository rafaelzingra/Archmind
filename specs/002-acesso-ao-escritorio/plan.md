# Plan: 002 - Acesso ao escritório

- **Ordem:** banco e conta/sessão no servidor primeiro (tudo depende da sessão); depois convites e equipe; depois as telas de entrada e convite; por fim o menu por papel, que consome `GET /api/sessao`.
- **Integração:** a tela só conhece o papel por `GET /api/sessao`; o servidor decide a permissão a cada chamada. O cookie viaja pelo proxy do Vite (mesma origem), então `SameSite=Strict` funciona no compose e em `npm run dev`. Contrato em [Solutions](solutions.md).
- **Riscos técnicos:** `Secure` em localhost (K1 do Grill); Spring Security bloqueando por engano os testes e a saúde da 001 (conferidos nos testes existentes); corrida no cadastro inicial (trava na transação); tempo de BCrypt nos testes (custo 10 é aceitável).
- **Validação:** banco vazio, `docker compose up --build`, criar a conta, convidar, abrir o link em outra janela anônima, entrar como equipe e ver o menu reduzido; tentar abrir `/financeiro` e `/equipe` como equipe; `./mvnw verify` e `npm run test`; PR com CI verde.
