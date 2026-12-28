# Spec: 001 - Base do projeto

**Branch:** `spec/001-base-do-projeto` · **Data:** 2026-12-28 · **Origem:** Feature 001 da visão do produto

## Contexto e limites

O repositório tem governança, CI, deploy e infra, mas não tem `backend/` nem `frontend/`. O objetivo é existir um esqueleto que sobe no computador com um comando, em Docker, com um teste de exemplo em cada parte e o CI verificando cada PR. Quem usa esta base é quem desenvolve; não há usuário final.

**Fora de escopo:** qualquer funcionalidade do produto (login, clientes, projetos); publicação em produção; criar ou alterar recursos na AWS.

**Decisões:** Java, React e AWS, conforme `docs/arquitetura.md`. Tudo é testado no computador com Docker. Do Grill: o esqueleto inclui banco com migration e uma página que mostra o estado do servidor. O armazenamento de arquivos sai desta feature e entra na 004, a primeira que o usa: a imagem do MinIO deixou de ser distribuída e nada aqui depende dela.

## Histórias

### US1 - Subir o projeto com um comando (P1)

Como quem desenvolve, quero subir tudo com um comando, para começar a trabalhar sem instalar nada além do Docker.

1. **Dado** um clone limpo e o Docker ligado, **quando** rodo `docker compose up --build`, **então** banco, servidor e tela sobem sem erro.
2. **Dado** o projeto no ar, **quando** abro a tela no navegador, **então** vejo o nome "Archmind" e o estado do servidor e do banco ("ok").
3. **Dado** o projeto no ar, **quando** chamo a verificação de saúde do servidor, **então** ele responde ok só se o banco responde.

### US2 - Testar cada parte (P1)

Como quem desenvolve, quero um teste de exemplo no servidor e outro na tela, para copiar o padrão nas próximas features.

1. **Dado** o Docker ligado, **quando** rodo os testes do servidor, **então** o teste de exemplo sobe um Postgres descartável, aplica as migrations e passa.
2. **Dado** só o Node instalado (sem a pilha no ar), **quando** rodo os testes da tela, **então** o teste de exemplo abre a página, com a resposta do servidor simulada, e confere o estado "ok".

### US3 - CI verifica cada PR (P1)

Como dono, quero que cada PR seja verificado sozinho, para não aceitar código quebrado.

1. **Dado** um PR com código novo, **quando** o CI roda, **então** o servidor é verificado e a tela passa por lint, build e audit (o Playwright roda só no PR para a `main`), e o check "CI results" fica verde.
2. **Dado** um PR só de documentos, **quando** o CI roda, **então** servidor e tela são pulados e o check fica verde.

### Casos de borda

- Banco ainda subindo: o servidor espera o banco ficar pronto em vez de cair.
- Porta já ocupada no computador: as portas vêm de variáveis com valor padrão, sem editar o compose.
- Sem Docker ligado: o teste do servidor falha com a mensagem "Docker não está ligado".

## Regras

- **R1:** nenhum segredo no repositório. Credenciais locais ficam num `.env.example` com valores só de desenvolvimento.
- **R2:** o banco só muda por migration Flyway versionada.
- **R3:** a verificação de saúde não exige login nem expõe dado do escritório.
- **R4:** o `docs/visao-do-produto.md` e o `metodo/` não mudam nesta feature.

## Interface

- **Referência:** sem protótipo. Página técnica, provisória, que as próximas features substituem.
- **Ações principais:** nenhuma; só mostra o estado.
- **Vazio, carregando e erro:** "Verificando...", "ok" ou "servidor indisponível".
- **No celular:** texto legível sem rolagem horizontal.

## Como saber que ficou certo

- **C1:** `docker compose up --build` num clone limpo sobe os três serviços e a tela mostra "ok" (US1).
- **C2:** `GET` da saúde retorna 200 com banco ok e 503 com banco parado (US1).
- **C3:** `./mvnw verify` (com Docker ligado) e `npm run test` (sem a pilha no ar) passam no computador (US2).
- **C4:** o CI do PR da feature roda o servidor e, na tela, lint, build e audit, e fica verde. O Playwright roda no CI só no PR para a `main`; antes disso a evidência é `npm run test` local (US3).
- **C5:** o `README.md` explica em até 10 linhas como subir e testar.
