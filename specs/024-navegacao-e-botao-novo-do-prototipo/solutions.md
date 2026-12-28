# Solutions: 024 - Navegação e botão Novo do protótipo

## Decisão

Quase tudo é frontend. Uma janela "Novo" única no `Layout` cria pelos endpoints que já existem. As pendências do sino e o contador de Cotações vêm de um provedor único (`PendenciasProvider`) que reaproveita `itensPrecisaDeVoce` (009). Só o servidor muda em um ponto: o campo `local` do compromisso. Enquadra-se em `docs/arquitetura.md`; não precisa de ADR. Alternativa descartada: manter as `/api/avisos` só do titular (duas listas divergentes).

## Contrato de API

Nada novo, exceto o compromisso (`/api/compromissos`, 005):

- `POST` e `PUT` aceitam `local` (texto opcional, até 120 caracteres; erro 400 em campo `local`: "O local pode ter até 120 caracteres"). No `PUT`, `local` ausente ou nulo mantém o atual; texto vazio limpa.
- Todas as respostas de compromisso (inclusive `GET /api/agenda`) trazem `local` (texto ou `null`).

O formulário "Novo" chama, sem alteração: `POST /api/tarefas` (`titulo`, `projetoId`, `dia`), `POST /api/compromissos` (`titulo`, `tipo`, `dia`, `inicio`, `fim`, `projetoId`, `local`), `POST /api/cotacoes` (`solicitante.nome`, `titulo`, `descricao`, `canal: "OUTRO"`) e `POST /api/contas` (`tipo`, `descricao`, `valorCentavos`, `vencimento`, `projetoId`, `repeticao`). A lista de projetos vem de `GET /api/projetos`. O sino lê `/api/avisos`, `/api/cotacoes`, `/api/contas` (titular) e `/api/tarefas` (todos).

## Dados

Migration com o próximo número livre: `alter table compromisso add column local text check (char_length(local) <= 120)`. Sem backfill (nulo).

## Segurança

Sem rota nova. O limite de dados continua no servidor, pela sessão. Equipe: `/api/cotacoes/**` e `/api/contas/**` seguem dando 403 e o provedor nem as chama (papel da sessão). `local` e todos os textos são renderizados como texto, nunca como HTML.

## Componentes

- **backend:** `AgendaController` (`Corpo` ganha `local`, `SELECT` e `mapear` devolvem, `validar` limita a 120); migration; `AgendaTest`.
- **frontend:**
  - `areas.ts`: ordem nova, sem Notas fiscais, campo `celular: 'barra' | 'mais'` (Painel, Agenda, Projetos na barra; as demais em "Mais"). `Layout` e `App` deixam de depender da ordem antiga.
  - `paginas/Janela.tsx`: janela modal e lateral (Esc, clique fora, "Fechar", foco inicial, Tab preso, foco devolvido ao botão de origem).
  - `paginas/Novo.tsx`: formulário e envio dos quatro tipos; `paginas/dadosNovo.ts`: função pura com a opção padrão por rota, o corpo de cada POST e o destino depois de salvar.
  - `paginas/pendencias.tsx`: `PendenciasProvider` e `usePendencias()` (itens, contador de Cotações, `recarregar`), com o carregamento do `Avisos.tsx` atual (15 s, `visibilitychange`, `EVENTO_AVISOS`, ignora resposta antiga).
  - `paginas/Salvo.tsx` (aviso "Salvo") e `paginas/Avisos.tsx` (vira a lateral, com as `Linha`s de `Painel.tsx` extraídas para um componente comum).
  - `Layout.tsx`: menu com contador, barra do topo (área, Novo, sino), barra inferior do celular com "Mais".
  - `LinhaPendencia.tsx`: a linha de pendência extraída de `Painel.tsx`, usada pelo painel e pela lateral. No celular, "Sair" (só com login) fica dentro de "Mais", já que o topo não tem mais o botão; o contador de Cotações também aparece em "Mais". `Compromisso.tsx` ganha o campo "Local" na edição (o `PUT` sem `local` mantém o atual).
  - `Tarefas.tsx`, `Cotacoes.tsx`, `Financeiro.tsx`, `Agenda.tsx`: removem botão e formulário de criação (R7); `NovaConta.tsx` e `NovoPedido` saem.
  - `Compromisso.tsx` só edita: sai o modo de criação (`criando`) e o botão "Novo compromisso" da `Agenda.tsx`. A rota `/agenda/compromissos/novo` não é mais tratada: `novo` vira um `:id` inexistente e mostra "não encontrado". O teste de `agenda.spec.ts` (linha 235, `?dia=2027-03-09`) passa a criar o compromisso pelo "Novo" da Agenda.

## Testes

- **Unidade (Playwright, sem navegador, se não houver runner):** `dadosNovo.ts` (opção padrão por rota, corpos, hora de fim com virada de meia-noite, destino).
- **Servidor:** `AgendaTest` com `local` em POST, PUT (mantém, troca, limpa), leitura e 400 acima de 120.
- **Tela (Playwright, `page.route`, relógio fixo):** C1 a C9, titular, equipe, login desligado, computador e celular; Esc, clique fora, Fechar e foco; erro de campo e falha do servidor; C10 a C14 (foco preso, "Nada pede decisão agora", 15 s com relógio controlado e aba oculta/visível, projetos e pendências com falha). Atualizar os testes de `tarefas`, `cotacoes`, `financeiro`, `agenda`, `acesso`, `sem-login` e `painel` que usam o que sai. Prints em `screenshots/`, por script temporário apagado depois, comparados com o protótipo (rolando a janela no celular).
