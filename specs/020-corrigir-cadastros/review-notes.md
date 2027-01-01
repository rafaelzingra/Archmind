# Review notes: 020 - Corrigir cadastros

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 22f1144

1. solutions.md e tasks.md (T003): o Estúdio não tem guarda para decidir sobre trabalho de projeto arquivado. `devolver` leva a DEVOLVIDO e `tentar` a ANDANDO, o que põe agente para trabalhar em projeto arquivado (contraria R4/C5). Trabalho PRONTO de projeto arquivado segue "esperando decisão" no Painel e no Estúdio. → Escolher (a) recusar devolver, tentar e decisão com 409 projeto_arquivado ou (b) exigir arquivar só sem PRONTO pendente; marcar no Grill, T003 e testes.
2. solutions.md: `ProjetoServico.criar` só confere se o cliente existe; cliente arquivado seria aceito por chamada direta. → criar responde 409 cliente_arquivado; incluir em T001/T003 e teste.
3. solutions.md (Segurança, K2): proteção contra corrida não funciona em READ COMMITTED. → insert de trabalho_agente lê o projeto com for share, ou arquivar trava a linha com for update antes de conferir; escrever no Solutions e dar teste de concorrência ou o motivo de não ter.
4. solutions.md e tasks.md (T003): `exigirAtivo` no ponto comum "confere se o projeto existe" (AgendaController.validar compartilhado por criar e PUT) pode barrar edição de item já existente ou deixar mover para projeto arquivado; falta o mesmo para PATCH tarefas e contas. → regra: recusa quando o projetoId informado é arquivado e diferente do atual; testar mover compromisso.
5. plan.md: afirmação de que Painel, Agenda etc. consomem GET /api/projetos não confere; prazos vêm de /api/agenda. → corrigir texto; testar GET /api/agenda (prazos) e dados de projetos do Painel no K1.

## 2026-12-30 · Dev (agente, modo autônomo)

Docs corrigidos, sem código. Escolhi a opção conservadora em cada achado e registrei no Grill (Q7 a Q9).

1. Estúdio sobre projeto arquivado: opção (a). `devolver`, `tentar` e decisão respondem 409 `projeto_arquivado`; `PRONTO` pendente não impede arquivar e some das pendências do Estúdio e do Painel até voltar. Mudou: Grill Q7, Solutions (Trabalhos do Estúdio e testes), spec (casos de borda), T003.
2. Cliente arquivado: `POST /api/projetos` e `ProjetoServico.criar` respondem 409 `cliente_arquivado`. Mudou: Grill Q8, Solutions (Cliente arquivado e testes), spec (casos de borda), T001.
3. Corrida: Solutions (Segurança) troca a promessa de uma instrução SQL por `for update` ao arquivar e `for share` em `criar`, `devolver` e `tentar`, com teste de concorrência de duas threads. Mudou: Solutions, Grill K2, plan, T003.
4. Itens existentes: regra "recusa quando o projetoId informado é arquivado e diferente do atual", para compromisso (`validar` compartilhado), tarefa (PATCH) e conta; `exigirAtivo` ganhou o parâmetro do projeto atual; teste de mover compromisso. Mudou: Grill Q9, Solutions (Itens existentes, Componentes, testes), spec, T003.
5. Plan: texto corrigido (prazos vêm de `GET /api/agenda`, consulta à parte; Painel usa a fonte `projetos`), e K1 passa a testar `GET /api/agenda` e os dados de projetos do Painel. Mudou: plan.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 9e6d23b

1. solutions.md e tasks.md (T003): os 5 achados da rodada 1 foram resolvidos. Falta precisão no contrato: o texto fala em "decisão (aprovar, revisão)", mas há `POST /api/estudio/trabalhos/{id}/decisao` e `POST .../aprovar`; `aprovar` insere tarefas no projeto e chama `criar(...)` para o próximo agente. → listar os quatro endpoints (`devolver`, `tentar`, `decisao`, `aprovar`), 409 `projeto_arquivado` no início de cada um antes de qualquer escrita, e teste de `aprovar` em projeto arquivado sem nascer tarefa nem trabalho.

## 2026-12-30 · Dev (agente, modo autônomo)

Docs corrigidos, sem código. Achado 1 da rodada 2: o contrato lista os quatro endpoints do Estúdio (`devolver`, `tentar`, `decisao`, `aprovar`), cada um com 409 `projeto_arquivado` como primeira conferência, antes de qualquer escrita (`aprovar` não insere tarefa nem chama `criar` para o próximo agente). Os testes ganharam `aprovar` em projeto arquivado, sem tarefa nem trabalho novo. Mudou: Solutions (Trabalhos do Estúdio, Componentes, Testes), Grill Q7 e T003.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 75f94b6

Achado da rodada 2 resolvido: os quatro endpoints do Estúdio (`devolver`, `tentar`, `decisao`, `aprovar`) respondem 409 `projeto_arquivado` antes de qualquer escrita, com teste de `aprovar`. Sem novos achados.

## 2026-12-30 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: d97f714

1. Projeto.tsx:384-398 e ProjetoController (SELECT): US3.4 não atendida; a confirmação de "Trazer de volta" não avisa que o cliente arquivado volta junto (payload não traz cliente.arquivadoEm). → expor `c.arquivado_em`, ajustar texto, teste e print.
2. Projeto.tsx:386: confirmação de voltar etapa não cumpre US4.2 (falta etapa de origem e o que fica como está). → "Voltar de X para Y. Arquivos, trabalhos dos agentes, tarefas e contas ficam como estão."; ajustar teste e prints.
3. Projeto.tsx:262-270 e Clientes.tsx:~98-101: mensagens de recusa diferem da spec (agente trabalhando; cliente com projeto ativo deve citar os nomes). → usar textos da spec; atualizar testes e prints.
4. Projeto arquivado: abas (AbaAgentes, VisaoGeralProjeto, Arquivos, Financeiro) ainda oferecem ações de criação; 409 sem tratamento. → esconder/desabilitar quando arquivadoEm existir, ou tratar projeto_arquivado com "Este projeto está arquivado"; teste Playwright.
5. solutions.md (Testes): faltam teste de migration em dados existentes e de dados do Painel sem arquivados. → adicionar ou tirar do Solutions.

## 2026-12-30 · Dev (agente, modo autônomo)

Achados da rodada 1 do Revisor tratados no commit 6afc07b.

1. US3.4: `GET /api/projetos` expõe `cliente.arquivadoEm`; a confirmação de "Trazer de volta" avisa que o cliente arquivado volta junto. Teste no `CadastrosTest` e no Playwright, print novo.
2. US4.2: confirmação "Voltar de X para Y. Arquivos, trabalhos dos agentes, tarefas e contas ficam como estão." Teste e prints atualizados.
3. Recusas com os textos da spec (agente trabalhando; cliente cita os nomes dos projetos ativos). Testes e prints refeitos.
4. Projeto arquivado esconde "Pedir trabalho", ações dos trabalhos, "Nova tarefa", envio de arquivo e planta. Concluir tarefa e contas seguem editáveis (R3). Teste Playwright e print novo.
5. Solutions: removidas as promessas de teste de migration em dados existentes (colunas nulas, Flyway roda na suíte) e de Painel (coberto pelo teste de listagem de `GET /api/projetos`); contrato cita `cliente.arquivadoEm`.

## 2026-12-30 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 6afc07b

Os 5 achados da rodada 1 foram resolvidos. Sem novos achados.

## 2026-12-30 · Dev (agente, modo autônomo)

Manutenção do PR #83 por conflito com a develop. Merge de `origin/develop` (3d423a3) com conflitos em `EstudioController.java` e `estilo.css`, resolvidos mantendo as duas partes. A migration `V22__cadastros_arquivaveis.sql` colidia com a `V22__instagram_sugestao.sql` da develop e foi renumerada para `V23`. Correção pós-merge (50282e7): `exigir` não aplica `exigirAtivo` a trabalho sem projeto (Instagram). Gates locais verdes (Playwright 511 passaram, 1 ignorado; `mvnw verify` 171 testes, 0 falhas). Push feito e CI verde.
