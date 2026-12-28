# Review notes: 025 - Projeto igual ao protótipo

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 0fac164

1. solutions.md (Componentes) e tasks.md T004: o Solutions diz que "Nova tarefa" abre o Novo por `useNovo().abrir('TAREFA')`, mas esse contexto não existe em `develop` (o `Layout.tsx` guarda só `novoAberto` em `useState`; o `Novo.tsx` não recebe tipo inicial) → descrever como trabalho novo (contexto no `Layout`, prop de tipo inicial no `Novo`, projeto vindo da rota) e incluir em T004 e nos testes de C6.
2. spec.md (US4.1 e C6) e solutions.md: a spec promete "até 5 compromissos de hoje em diante", mas o Solutions busca janela de 42 dias em `GET /api/agenda` → escrever a janela de 42 dias na US4.1 e em C6.
3. solutions.md (Contrato e Dados): "PNG ou JPG" não fixa extensões (`png`, `jpg`, `jpeg`, como `TiposDeArquivo`/`abreNaTela`) e falta o erro do `PUT` para `plantaArquivoId` UUID malformado → fixar extensões e o erro, com teste no `ProjetosTest`.
