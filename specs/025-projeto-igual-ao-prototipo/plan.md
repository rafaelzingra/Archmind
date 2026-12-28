# Plan: 025 - Projeto igual ao protótipo

- **Ordem:** servidor primeiro (colunas, `PUT`, `planta`), porque a tela depende do contrato; depois lista e cabeçalho com planta; depois a escolha da planta nos arquivos; depois as abas com tarefas, compromissos e parcelas.
- **Integração:** `Planta.tsx` é usada pela lista e pelo cabeçalho. "Nova tarefa" usa o `Novo` do `Layout` (024) por um contexto novo (T004), sem formulário próprio (R7 da 024). Contratos no [Solutions](solutions.md).
- **Riscos técnicos:** um link por planta na lista (K1 do Grill); filtros no navegador dependem dos campos `projeto` das APIs de tarefas e compromissos; nome de arquivo (`Projeto.tsx` e `projeto*.ts` em pastas iguais, K4); migration com número livre (K3).
- **Validação:** `npx tsc -b` antes do Playwright; `npm run test` e `./mvnw verify`; `docker compose up --build` e conferir lista, projeto, "Usar como planta", abas e "Abrir" com titular e equipe, no computador e no celular.
