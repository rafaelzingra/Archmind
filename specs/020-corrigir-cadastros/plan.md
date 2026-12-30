# Plan: 020 - Corrigir cadastros

- **Ordem:** servidor primeiro (migration, cliente, projeto, guardas de criação), porque a tela depende do contrato do [Solutions](solutions.md). Depois as telas de projeto e de clientes. Os guardas de criação ficam no servidor junto do arquivamento, para o arquivar já nascer completo.
- **Integração:** a tela só usa os endpoints do Solutions. O filtro de arquivado fica em `GET /api/projetos` e `GET /api/clientes`, que Compromisso, Novo, PedirTrabalho e o Painel (fonte `projetos`) consomem, e na consulta de `prazos` de `GET /api/agenda`, que é outra consulta e leva o filtro à parte. Nenhuma tela muda por causa do filtro.
- **Riscos técnicos:**
  - Lugar de listagem esquecido (K1 do Grill): o teste de integração cria um projeto arquivado e confere cada consulta que lê `projeto`, incluindo `GET /api/agenda` (prazos), os dados de projetos do Painel e a sugestão do Estúdio. A busca por `from projeto` e `join projeto` no backend é o roteiro.
  - Corrida entre arquivar e pedir trabalho (K2): `for update` no arquivar e `for share` em quem põe agente para trabalhar, como no Solutions, com teste de concorrência.
  - Número da migration: conferir `develop` e `feat/*` na hora.
  - Nome do arquivo de tela: `Clientes.tsx` não pode colidir com um `clientes.ts` (ver "Armadilhas" em `docs/arquitetura.md`); apoio, se houver, em `dadosClientes.ts`.
- **Validação:** suíte de integração e Playwright passando; `npx tsc -b` antes do Playwright; ponta a ponta no Docker: criar cliente e projeto, corrigir cada um, voltar etapa, arquivar, achar nos arquivados, trazer de volta e conferir o Financeiro; prints do computador e do celular das telas novas e alteradas.
