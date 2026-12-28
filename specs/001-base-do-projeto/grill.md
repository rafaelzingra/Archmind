# Grill: 001 - Base do projeto

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** nenhuma. A feature só usa o que já está no repositório (CI, `infra/`, `scripts/deploy`).
- **Insumos externos:** nenhum. Tudo roda local em Docker. Conta AWS, OIDC e custo ficam para a Feature 010 e não são critério de conclusão.

## Perguntas

### Q1 - O esqueleto inclui banco e armazenamento de arquivos?

- **A (recomendada):** sim, Postgres com uma migration Flyway inicial e MinIO (compatível com S3), sem uso funcional ainda. Evita retrabalho de Docker nas Features 002 e 004.
- **B:** só servidor e tela; banco e arquivos entram quando forem usados.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B.

### Q2 - Como o teste do servidor usa o banco?

- **A (recomendada):** Testcontainers, que sobe um Postgres descartável. Não depende do compose estar no ar e o CI do GitHub tem Docker.
- **B:** usar o Postgres do compose.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B.

### Q3 - Qual a tela mínima?

- **A (recomendada):** uma página que chama a saúde do servidor e mostra "ok". Dá algo para o Playwright testar de ponta a ponta.
- **B:** página vazia com título.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B.

### Q4 - O compose serve também para produção?

- **A (recomendada):** não. É só desenvolvimento local; produção é sem servidor ligado (ADR-002) e não é desta feature.
- **B:** compartilhar imagens com o deploy.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B.

## Riscos

- **K1:** o CI já espera `backend/mvnw`, `frontend/package-lock.json` e scripts `lint`, `build` e `test`. Se faltar um, o CI quebra. Os nomes ficam fixados no Solutions e conferidos no PR.
- **K2:** o Playwright só roda no CI em PR para a `main`. O teste de tela precisa passar no computador; o CI o confirma só no lançamento. Aceito.
- **K3:** o Spotless (`formatar` no config) precisa estar no `pom.xml`, senão o comando de formatação falha.
