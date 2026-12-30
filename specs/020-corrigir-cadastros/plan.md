# Plan: 020 - Corrigir cadastros

- **Ordem:** servidor primeiro (migration, cliente, projeto, guardas de criação), porque a tela depende do contrato do [Solutions](solutions.md). Depois as telas de projeto e de clientes. Os guardas de criação ficam no servidor junto do arquivamento, para o arquivar já nascer completo.
- **Integração:** a tela só usa os endpoints do Solutions. Os filtros de arquivado ficam nas consultas de `GET /api/projetos` e `GET /api/clientes`, que Painel, Agenda, Compromisso, Novo e PedirTrabalho já consomem, então eles escondem o arquivado sem mudança de tela.
- **Riscos técnicos:**
  - Lugar de listagem esquecido (K1 do Grill): o teste de integração cria um projeto arquivado e confere cada consulta que lê `projeto`. A busca por `from projeto` e `join projeto` no backend é o roteiro.
  - Corrida entre arquivar e pedir trabalho (K2): condição na própria instrução SQL, como no Solutions.
  - Número da migration: conferir `develop` e `feat/*` na hora.
  - Nome do arquivo de tela: `Clientes.tsx` não pode colidir com um `clientes.ts` (ver "Armadilhas" em `docs/arquitetura.md`); apoio, se houver, em `dadosClientes.ts`.
- **Validação:** suíte de integração e Playwright passando; `npx tsc -b` antes do Playwright; ponta a ponta no Docker: criar cliente e projeto, corrigir cada um, voltar etapa, arquivar, achar nos arquivados, trazer de volta e conferir o Financeiro; prints do computador e do celular das telas novas e alteradas.
