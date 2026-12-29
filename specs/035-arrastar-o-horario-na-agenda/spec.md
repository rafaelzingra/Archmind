# Spec: 035 - Arrastar o horário na Agenda

**Data:** 2026-12-29 · **Origem:** Feature 035, pedido direto do dono. Documento único, com o desenho junto, porque a mudança é pequena.

## Comportamento (computador)

1. Arrastar um compromisso sobre as horas mostra uma prévia com o novo horário; ao soltar, dia e horário mudam juntos.
2. O horário vai de 15 em 15 minutos, a duração se mantém e o compromisso não sai das horas mostradas na grade.
3. Deslocamento vertical de até 7 minutos não muda o horário, para quem só quer trocar o dia.
4. Soltar sobre o nome do dia muda só o dia.
5. O recado diz o que mudou: "agora é quinta", "agora é às 12:15" ou "agora é quinta, às 11:15".
6. Falha ao gravar: mensagem geral, e o compromisso fica onde estava.

No celular nada muda: o horário continua em "Editar compromisso". Isto substitui a R4 da 026 só para o arrastar; a janela continua mudando apenas o dia.

## Desenho

- `PATCH /api/compromissos/{id}/dia` aceita também `inicio` e `fim`, opcionais e sempre juntos, com a validação do cadastro. Sem eles, o horário se mantém. Sem migration.
- `horarioSolto` em `semana.ts` calcula o horário; `Agenda.tsx` cuida da prévia e do soltar.
