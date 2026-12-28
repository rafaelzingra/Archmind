# Tasks: 024 - Navegação e botão Novo do protótipo

Feitas na `feat/024-navegacao-e-botao-novo-do-prototipo`, criada a partir da `spec/024-navegacao-e-botao-novo-do-prototipo` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [x] T001 [US2] **Local do compromisso**: migration, `local` em POST, PUT e leituras de compromisso, e testes de `AgendaTest` (C4, parte do servidor) passam ([Solutions](solutions.md))
- [x] T002 [US1] **Menu e topo**: `areas.ts` na ordem nova, sem Notas fiscais, com posição no celular; `Layout` com topo (área, "Novo" ainda sem ação, sino) e barra do celular com "Mais"; testes de C1, C7 e C8 (menu) passam
- [x] T003 [US4] **Pendências, contador e lateral de avisos**: `PendenciasProvider`, contador de Cotações no menu, sino e lateral igual ao "Precisa de você" (linhas compartilhadas com o painel), para titular e equipe; estado vazio, atualização a cada 15 s, ao voltar à aba, e falha com "Tentar de novo"; testes de C2, C6, C11, C12 (15 s e aba) e C14 (pendências) passam
- [x] T004 [US3] **Janela comum**: `Janela.tsx` com Esc, clique fora, "Fechar" e foco; usada pela lateral; foco entra e Tab fica preso; testes de C5 (avisos) e C10 passam
- [x] T005 [US2] **Novo**: `Novo.tsx` e `dadosNovo.ts` com os quatro tipos, opção padrão pela tela e projeto preenchido, destino e aviso "Salvo", atualização das pendências depois de salvar; padrões da Q7; erro de campo, falha do servidor e projetos que não carregam; testes de C3, C4, C5, C8, C12 (depois de salvar) e C13 e C14 (projetos) passam
- [ ] T006 [US2] **Sair dos formulários antigos**: remover botões e formulários de criação de Tarefas, Cotações, Financeiro, Agenda e Compromisso (R7), apagar `NovaConta.tsx` e `NovoPedido`; em `Compromisso.tsx` e `App.tsx` tirar o modo de criação e a rota `novo`; reescrever na mesma task o teste de `agenda.spec.ts` (linha 235, `/agenda/compromissos/novo?dia=`) para criar pelo "Novo" e atualizar os demais testes que usavam o que saiu; teste de C9 passa
- [ ] T007 [US1 a US4] **CI verde e validação ponta a ponta**: `npx tsc -b`, `npm run test` e `./mvnw verify` verdes; `docker compose up --build` conferido com titular, equipe e login desligado, no computador e no celular; prints comparados com o protótipo; PR para a `develop` com o check "CI results" verde

## Ordem

T001 é independente. T002, T003, T004 e T005 em sequência (T005 usa a janela de T004 e o provedor de T003). T006 depois de T005. T007 por último.
