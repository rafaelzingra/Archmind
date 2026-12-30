# Deploy na AWS

> **Desligado.** O dono cancelou a publicação em 30/12/2026, e o Archmind roda só no computador. Este guia fica guardado, sem uso.

Como o Archmind é publicado. A infraestrutura está em Terraform (`infra/`): S3 e CloudFront para a tela, Lambda para o servidor, SSM para os segredos e um bucket para o backup. O banco é um PostgreSQL no Neon, criado à mão. Região `us-east-1`.

Enquanto a variável `AWS_DEPLOY_ROLE_ARN` não existir no GitHub, o merge na `main` não publica nada.

## Workflows

| Arquivo | Quando roda | O que faz |
|---|---|---|
| `ci.yml` | todo PR | testa só as áreas alteradas; `CI results` resume tudo |
| `main-source.yml` | PR para a `main` | falha se o PR não vier da `develop` |
| `deploy.yml` | push na `main` | vê o que mudou e chama os dois abaixo |
| `deploy-infra.yml` | pelo Deploy ou à mão | `terraform apply` |
| `deploy-app.yml` | pelo Deploy ou à mão | migrations, Lambda, tela e checagens finais |
| `db-backup.yml` | domingo, 06:00 UTC, ou à mão | `pg_dump` para o S3, guardado por 30 dias |

Mudança em `infra/` publica a infra. Mudança em `backend/` ou `frontend/` publica o app. Nas duas, a infra vai primeiro, e o app não roda se ela falhar.

## O que o código precisa ter

- `backend/` com `./mvnw`, um perfil Maven `lambda` que gera `backend/target/archmind-lambda.zip` e o plugin do Flyway.
- A classe `com.archmind.backend.lambda.StreamLambdaHandler`. Com outro nome, mude `handler` em `infra/lambda.tf`.
- Toda a API em `/api`, com 401 ou 403, sem HTML, para quem não tem sessão. `/actuator/health` responde sem consultar o banco.
- O servidor recusa com 403 a requisição sem o cabeçalho `X-Origin-Secret` igual a `ORIGIN_SECRET`, quando essa variável existe.
- `frontend/` com `npm run build` gerando `dist/`, e uma rota `/login`.

## Primeira publicação

Cria recursos na AWS: só com o custo aprovado pelo dono e um alerta de orçamento já criado na conta.

1. Crie o projeto no Neon.
2. Com acesso de administrador à conta AWS, rode `bash infra/bootstrap/github-oidc.sh`. Ele cria a role que o GitHub usa, limitada à `main` e, onde a AWS permite, a recursos `archmind-*`. Imprime o `AWS_DEPLOY_ROLE_ARN`.
3. No GitHub, em Settings, Secrets and variables, Actions, cadastre:
   - Variáveis: `AWS_REGION` (`us-east-1`), `NEON_POOLER_URL` (JDBC do endereço `-pooler`), `NEON_DIRECT_JDBC_URL` (JDBC do endereço direto) e, por último, `AWS_DEPLOY_ROLE_ARN`.
   - Secrets: `NEON_USER`, `NEON_PASSWORD` e `NEON_DIRECT_URL` (`postgresql://...`, usado no backup).
4. Na aba Actions, a partir da `main`, rode o Deploy infra e depois o Deploy app.
5. Cadastre as variáveis `AWS_BACKUP_ROLE_ARN` e `BACKUP_BUCKET`, mostradas no resumo do Deploy infra. O backup fica desligado até elas existirem.

## Voltar uma versão

`aws lambda update-alias --function-name archmind-backend --name live --function-version <versão>`. O próximo Deploy app publica uma versão nova.
