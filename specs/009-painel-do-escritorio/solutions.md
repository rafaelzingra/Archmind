# Solutions: 009 - Painel do escritório

## Decisão

Só frontend. O painel lê as APIs existentes e soma no navegador, como a 006 e a 008. Sem migration, rota, dependência ou serviço novos. Enquadra-se em `docs/arquitetura.md`; não precisa de ADR.

## Contrato de API

Nenhum novo, e nenhum existente muda. A tela consome, só leitura:

| Chamada | Quem | Uso |
|---|---|---|
| `GET /api/agenda?de=hoje&ate=hoje` (005, 007) | todos | "Hoje": `compromissos`, `prazos`, `orcamentos` (vazio para equipe) |
| `GET /api/tarefas` (006) | todos | tarefas atrasadas |
| `GET /api/projetos` (003) | todos | indicador e lista de projetos |
| `GET /api/avisos` (007) | só titular | itens de cotação em "Precisa de você" |
| `GET /api/cotacoes` (007) | só titular | indicador "Orçamentos a enviar" e pedidos novos |
| `GET /api/contas` (008) | só titular | contas vencidas e indicadores de caixa |

Papel vem da sessão (`sessao.tsx`); equipe não dispara as três últimas.

## Regras de implementação

- **Funções compartilhadas (R3):** `totaisDoMes`, `emAtraso` e `reais` de `paginas/dinheiro.ts`, `atrasada` de `paginas/dadosTarefas.ts`, `chegou` e `diasEntre` de `paginas/pedidos.ts` são importadas, não copiadas. O que o painel precisar a mais (por exemplo, "a receber em aberto do mês") entra nesses mesmos arquivos, sem mudar o comportamento atual.
- **Itens de "Precisa de você":** montados em `paginas/dadosPainel.ts` (função pura, com `hoje` injetado). Ordem: `ORCAMENTO_ATRASADO`, contas vencidas (por vencimento, mais antigas primeiro), `ORCAMENTO_A_VENCER`, tarefas atrasadas (por dia), `NOVA_SOLICITACAO` (mais recentes primeiro). Pedido com mais de um aviso aparece uma vez, o mais urgente (os avisos da 007 já são por situação, então basta deduplicar por `cotacaoId`). Link da conta: `/financeiro?mes=<AAAA-MM do vencimento>&aba=receber|pagar`.
- **Relógios:** `/api/avisos` e o texto dos itens de cotação seguem o relógio do servidor (America/Sao_Paulo, 007); contas, tarefas, "Hoje" e indicadores seguem a data local do navegador. A tela não recalcula o estado dos avisos. Perto da meia-noite as duas podem divergir por pouco tempo. Nos testes, o relógio do navegador e os dados dos avisos são coerentes (C1).
- **Hoje:** `de` e `ate` = data local do navegador. Ordem: compromissos por `inicio`, depois prazos por nome, depois orçamentos por solicitante.
- **Indicadores:** Projetos ativos = `projetos.length`, "N em obra" = etapa `OBRA`. Orçamentos a enviar = cotações `A_ENVIAR`; "N pedidos novos" = `NOVO`. A receber no mês = soma das contas `RECEBER` abertas com vencimento no mês de hoje; "em atraso" = soma das `RECEBER` abertas vencidas de qualquer mês. Saldo previsto = o de `totaisDoMes` no mês de hoje.
- **Carga:** `Promise.allSettled` em paralelo; cada bloco guarda seu próprio estado (carregando, ok, erro). Recarrega no `visibilitychange` quando a aba volta a ficar visível. Ignora resposta de carga antiga.
- **Papel:** a tela decide as chamadas por `papel` da sessão; sem checagem nova no servidor (`/api/cotacoes/**` e `/api/contas/**` já dão 403 para equipe; `/api/avisos` dá 200 com lista vazia).
- **Texto:** títulos e nomes renderizados como dado, nunca como HTML.

## Componentes

- **backend/**: nada.
- **frontend/**: `areas.ts` ganha `/painel` como primeiro item (todos os papéis; ícone de painel); `App.tsx` registra `/painel` com a tela `Painel`, e `/`, rota desconhecida e `Entrar.tsx` apontam para `/painel` (o laço de `AREAS` precisa excluir `/painel`, como já faz com Agenda e Cotações). Arquivos novos: `paginas/Painel.tsx` e `paginas/dadosPainel.ts` (não `painel.ts`: no Windows e no macOS `Painel.tsx` e `painel.ts` colidem por maiúscula, e o TypeScript recusa). Estilo do protótipo; o contador de pedidos novos do menu do protótipo não entra (o sino da 007 cobre).

## Testes

- **Unitário da função pura (`dadosPainel.ts`, no que o projeto usar para testes de frontend; se não houver runner de unidade, coberto pelo Playwright):** ordem, deduplicação, corte em 8, "hoje" injetado.
- **Tela (Playwright, `page.route`, relógio fixo):** titular com dados de exemplo (C1 a C3, incluindo saldo 20.330 de janeiro de 2027 e cada link); vazio nos três blocos; uma API falhando afeta só o bloco dela e "Tentar de novo" funciona; equipe com tarefas, agenda e Projetos ativos, sem nenhuma requisição a `/api/cotacoes`, `/api/avisos` ou `/api/contas` (C4); login e `/` caem em `/painel`, menu com "Painel" primeiro (C5); computador e celular. Os prints de `screenshots/` saem de script temporário, apagado depois.
- **Servidor:** sem mudança; a suíte anterior (inclusive o 403 de cotações e contas e os avisos vazios para equipe) segue passando em `./mvnw verify`.
