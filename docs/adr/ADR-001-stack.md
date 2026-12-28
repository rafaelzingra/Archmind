# ADR-001 - Stack

**Status:** Aceita (28/12/2026)

## Contexto

Aplicativo web pequeno, mantido por uma pessoa com agentes de IA.

## Decisão

React, TypeScript e Vite na tela. Java e Spring Boot com Spring JDBC no servidor. PostgreSQL com Flyway.

## Alternativas descartadas

- **Next.js e Supabase:** login, arquivos e tempo real viriam prontos, mas com custo mensal fixo no uso real e sem aproveitar os workflows de deploy na AWS que o dono já usa.
- **JPA:** esconde as consultas, e o SQL explícito facilita conferir o limite de dados na revisão.
- **Criar o schema na subida do servidor:** quebra com várias instâncias. As migrations rodam por comando separado, antes da publicação.

## Consequências

- Duas linguagens e dois builds para manter.
- Frontend e API ficam na mesma origem em produção, então não há CORS.
- **Tempo real:** o servidor em Lambda não mantém conexão aberta. A tela busca as mudanças do projeto aberto a cada poucos segundos, o que basta para um escritório.
- **Trabalho longo dos agentes:** roda em segundo plano, fora da requisição da tela, com o andamento gravado no banco. Desde 28/12/2026, quem executa é o Claude do computador, não a API (`docs/arquitetura.md`).
