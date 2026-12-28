# Solutions: 026 - Agenda igual ao protótipo

## Decisão

Só frontend. A Agenda passa a usar a `Janela` e o aviso da 024 e a mostrar dias e horas pelas regras da spec. Enquadra-se em `docs/arquitetura.md`; não precisa de ADR. Alternativa descartada: tipo `OBRA` no servidor (Grill, Q1).

## Contrato de API

Só muda um texto: a validação de tipo em `AgendaController.java:186` passa de "Escolha Reunião ou Visita" para "Escolha Reunião ou Obra" (R1; valor e campo inalterados). Usa `GET /api/agenda?de&ate` (compromissos com `local`, `prazos` com `etapa`, `orcamentos`), `GET /api/compromissos/{id}` quando precisar do detalhe e `PATCH /api/compromissos/{id}/dia` com `{ dia }` (005, como a Agenda já faz). Erros: 404 vira "Compromisso não encontrado" e recarrega; os demais, a mensagem geral.

## Dados

Sem migration.

## Segurança

Sem rota nova. Textos (título, local, projeto) são renderizados como texto, nunca HTML. A equipe continua vendo a Agenda; `orcamentos` só vem para o titular, como hoje.

## Componentes

- **`semana.ts`:** `ROTULO_TIPO.VISITA` passa a "Obra" (R1); `diasVisiveis(segunda, compromissos, prazos, orcamentos)` devolve segunda a sexta mais sábado e domingo com algo; `tituloDaSemana` vai da segunda à sexta (não ao domingo), mesmo com fim de semana visível; `horasDaGrade` já cobre 8 às 17 (fim em 18) e estende para compromissos fora do intervalo; fica como está; `textoDoPrazo` e `rotuloDiaMinusculo` para a R2 e a mensagem.
- **`Agenda.tsx`:** colunas dos dias visíveis; prazos e orçamentos no topo como "Prazo ..."; bloco vira botão que abre a janela (no lugar do link); arrastar mantém o `dataTransfer` atual, com o destaque `dia-sobre` na cor do protótipo; lista por dia no celular com "Dia livre"; troca de semana ao lado do título, em estilo discreto.
- **`JanelaCompromisso.tsx` (novo, usa `Janela`):** dados do compromisso, `<select>` "Mudar para outro dia" com os dias visíveis da semana (mais o dia atual do compromisso), "Abrir <projeto>" (link para `/projetos/:id`) e "Editar compromisso" (link para `/agenda/compromissos/:id`).
- **Aviso de mudança de dia:** usa `Recado.tsx` (`dizer("<título> agora é <dia>")`), sem alterar `Salvo.tsx`.
- **`estilo.css`:** colunas por número de dias visíveis (variável CSS), cores de "Obra" e "Reunião" e do prazo como no protótipo.
- **`Compromisso.tsx`, `Novo.tsx`, `dadosNovo.ts`, `Projeto.tsx`:** só onde mostram o rótulo do tipo, via `ROTULO_TIPO`.

## Testes

- **Backend:** `AgendaTest` confere a nova mensagem de tipo inválido.
- **Unidade (Playwright, sem navegador):** `semana.ts` (título, dias visíveis, horas, textos).
- **Tela (Playwright, `page.route`, relógio fixo):** C1 a C8, no computador e no celular; mudar o dia pela janela e arrastando; falha 500 e 404 ao mover. Atualizar `agenda.spec.ts` e `novo.spec.ts` (K1). Prints em `screenshots/` por script temporário apagado depois, comparados com `agenda.png` e `celular-agenda.png`.
