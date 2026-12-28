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

Ainda não há código. A Feature 001 cria a base e preenche esta seção com os comandos. Vai precisar de Docker, Java 21 e Node.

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
