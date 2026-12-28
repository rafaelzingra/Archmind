# Spec: 003 - Clientes e projetos

**Branch:** `spec/003-clientes-e-projetos` · **Data:** 2026-12-28 · **Origem:** Feature 003 da visão do produto

## Contexto e limites

Cada projeto vive espalhado em pastas e conversas. Esta feature cria o cadastro de clientes e de projetos, a lista de projetos e a página de cada projeto, com etapa atual, prazo, área e dados do cliente. Quem usa: titular e equipe (Projetos é área dos dois papéis, feature 002).

**Fora de escopo:** arquivos; financeiro do projeto; agentes; editar ou excluir cliente e projeto; voltar etapa; busca e filtros; tela própria de clientes; abas da página do projeto (a aba "Arquivos" é da 004).

**Decisões:** cada projeto é armazenado separadamente (registro próprio, aberto e gravado sem tocar nos outros). Etapas, em ordem: Briefing, Estudo preliminar, Anteprojeto, Executivo e Obra (suposição da visão do produto). Do Grill: o cliente é um registro próprio, reaproveitável em vários projetos; todo projeto nasce em Briefing; a etapa só avança, uma por vez.

## Histórias

### US1 - Cadastrar cliente e projeto (P1)

Como arquiteta, quero cadastrar um projeto e o cliente dele, para ter tudo num lugar só.

1. **Dado** que estou em "Projetos", **quando** clico em "Novo projeto" e informo nome, prazo, área (m²) e o cliente, **então** o projeto é criado na etapa Briefing e abre a página dele.
2. **Dado** o formulário, **quando** escolho "Novo cliente" e informo nome (obrigatório), e-mail e telefone (opcionais), **então** cliente e projeto são criados juntos, de uma vez só, e o cliente fica na lista para os próximos projetos.
3. **Dado** que já há clientes, **quando** abro o formulário, **então** posso escolher um deles em vez de criar outro.
4. **Dado** nome vazio, prazo ausente, área zero ou negativa, ou cliente não escolhido, **quando** envio, **então** vejo o erro ao lado do campo e nada é salvo, nem o cliente novo.

### US2 - Ver todos os projetos (P1)

Como usuária, quero uma lista com todos os projetos, para saber o que está em andamento.

1. **Dado** projetos cadastrados, **quando** abro "Projetos", **então** vejo cada um com nome, cliente, etapa, prazo e área, ordenados pelo prazo mais próximo.
2. **Dado** nenhum projeto, **quando** abro "Projetos", **então** vejo "Nenhum projeto ainda" e o botão "Novo projeto".
3. **Dado** um prazo já passado em projeto que não está em Obra, **quando** vejo a lista, **então** o prazo aparece marcado como vencido.

### US3 - Abrir um projeto (P1)

Como usuária, quero abrir um projeto, para ver os dados dele e do cliente.

1. **Dado** a lista, **quando** clico num projeto, **então** vejo etapa atual, prazo, área e os dados do cliente (nome, e-mail, telefone) numa página só dele.
2. **Dado** um projeto de outro escritório ou inexistente, **quando** abro o endereço, **então** vejo "Projeto não encontrado".

### US4 - Avançar a etapa (P1)

Como usuária, quero avançar a etapa do projeto, para refletir onde ele está.

1. **Dado** um projeto em qualquer etapa menos Obra, **quando** clico em "Avançar para <próxima etapa>", **então** a etapa muda para a seguinte, na página e na lista.
2. **Dado** um projeto em Obra, **quando** abro a página, **então** não há botão de avançar.
3. **Dado** que outra pessoa já avançou a etapa enquanto minha tela estava aberta, **quando** clico em avançar, **então** nada é pulado: vejo "A etapa mudou. Veja a atual e tente de novo" e a tela atualiza.

### Casos de borda

- Campos de texto sem espaços nas pontas; nome do cliente repetido é permitido (clientes homônimos existem).
- Prazo no passado é aceito (projeto já em andamento).
- Equipe e titular fazem tudo isso, sem diferença.

## Regras

- **R1:** todo cliente e projeto pertence ao escritório da sessão; o escritório nunca vem de campo da tela, e o cliente de um projeto tem de ser do mesmo escritório (`docs/arquitetura.md`).
- **R2:** a etapa só muda para a seguinte da ordem, nunca por valor livre enviado pela tela.
- **R3:** nome do projeto e do cliente até 120 caracteres, e-mail até 254, telefone até 30; área em m², maior que zero, até 2 casas; prazo é uma data.
- **R4:** `docs/visao-do-produto.md` e `metodo/` não mudam nesta feature.

## Interface

- **Referência:** protótipo navegável, telas "Projetos" e "Projeto"; os dados dele são exemplos. A página do projeto mostra só o resumo (sem abas).
- **Ações principais:** novo projeto, escolher ou criar cliente, abrir projeto, avançar etapa.
- **Vazio, carregando e erro:** "Nenhum projeto ainda"; "Carregando..."; erro de campo ao lado do campo; falha do servidor em "Algo deu errado. Tente de novo".
- **No celular:** lista em cartões, formulário em coluna, sem rolagem horizontal.

## Como saber que ficou certo

- **C1:** criar cliente e projeto, listar e abrir funcionam, e a etapa inicial é Briefing (US1, US2, US3).
- **C2:** avançar percorre as cinco etapas em ordem, para em Obra e rejeita avanço com etapa desatualizada (US4).
- **C3:** sem sessão, 401; projeto ou cliente de outro escritório retorna 404 e não aparece na lista (R1).
- **C4:** testes do servidor (`./mvnw verify`) e da tela (`npm run test`) passam; prints da lista e da página do projeto, no computador e no celular, em `screenshots/` (US2, US3).
- **C5:** o CI do PR fica verde.
