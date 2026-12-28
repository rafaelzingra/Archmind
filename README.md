# Archmind

Sistema para um escritório de arquitetura cuidar da gestão e desenvolver projetos em um só lugar, com agentes de IA especializados que trabalham sob a aprovação da arquiteta.

## O que faz

| Área | Para quê |
|---|---|
| Painel | Ver o que pede decisão hoje e os indicadores do escritório |
| Agenda | Reuniões, visitas e prazos, com arrastar entre os dias |
| Tarefas | Lista de afazeres e planner da semana |
| Cotações | Receber pedidos, ser avisada e enviar o orçamento no prazo |
| Projetos | Um espaço para cada projeto, com etapas e arquivos em tempo real |
| Estúdio | Agentes de arquitetura, design 3D, marcenaria, projeto executivo e revisão |
| Financeiro | Contas a pagar e a receber e emissão de nota fiscal |
| Instagram | Estatísticas da conta e roteiros de conteúdo |

O projeto está no início: a ordem de construção e o que já foi entregue estão no [roadmap](docs/visao-do-produto.md#roadmap).

## Tecnologia

React, TypeScript e Vite na tela; Java e Spring Boot no servidor; PostgreSQL; AWS com Terraform. Os motivos estão em [arquitetura](docs/arquitetura.md).

## Rodar no computador

Precisa de Docker. Para testar o código, também Java 21 e Node.

1. `cp .env.example .env` (opcional; sem ele valem os padrões)
2. `docker compose up --build`
3. Abra http://localhost:5173/estado: deve mostrar "ok"
4. Testes: `npm --prefix frontend run test` e `cd backend && ./mvnw verify`

### Primeiro acesso

Com o banco vazio, abra http://localhost:5173: a tela pede o cadastro do escritório (nome, seu nome, e-mail e senha) e você entra como titular.
Depois, em "Equipe", informe o e-mail e o papel da pessoa, copie o link do convite e envie a ela; o cadastro inicial não abre de novo.
A pessoa abre o link, informa nome e senha e entra com o papel do convite.

## Branches

| Branch | Recebe | Significa |
|---|---|---|
| `develop` | PR de cada mudança, testada no computador com Docker | Desenvolvimento |
| `main` | Somente PR vindo da `develop` | Produção |

## Documentos

- [Visão do produto e roadmap](docs/visao-do-produto.md)
- [Arquitetura](docs/arquitetura.md)
- [Regras de tela](docs/regras-de-tela.md)
- [Como o projeto é tocado](metodo/README.md)
