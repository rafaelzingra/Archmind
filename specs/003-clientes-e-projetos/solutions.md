# Solutions: 003 - Clientes e projetos

## Decisão

Mesmo desenho da 002: Spring JDBC no servidor, React Router na tela, sessão por cookie. Cada projeto é uma linha própria em tabela própria, lida e gravada só pelo id dele. Enquadra-se em `docs/arquitetura.md`; não precisa de ADR.

## Dados

Migration `V3__projetos.sql`:

- `cliente(id uuid pk, escritorio_id fk, nome, email null, telefone null, criado_em)`
- `projeto(id uuid pk, escritorio_id fk, cliente_id fk, nome, prazo date, area_m2 numeric(10,2) check > 0, etapa, criado_em)`. `etapa` com check em `BRIEFING`, `ESTUDO_PRELIMINAR`, `ANTEPROJETO`, `EXECUTIVO`, `OBRA`, padrão `BRIEFING`.
- Índices em `projeto(escritorio_id, prazo)` e `cliente(escritorio_id, nome)`.

## Contrato de API

Todas exigem sessão (401 sem ela), sem restrição de papel. O `escritorio_id` vem da sessão (R1 da spec). Erros no formato da 002 (`{"erro":...}`; 400 com `campos`).

| Método e caminho | Corpo e resposta |
|---|---|
| `GET /api/clientes` | 200 `[{id,nome,email,telefone}]` por nome |
| `POST /api/clientes` | `{nome,email?,telefone?}` → 201 `Cliente` |
| `GET /api/projetos` | 200 `[Projeto]` ordenado por `prazo`, depois `nome` |
| `POST /api/projetos` | `{nome,prazo,areaM2}` mais `clienteId` (existente) **ou** `cliente:{nome,email?,telefone?}` (novo), nunca os dois → 201 `Projeto` (etapa `BRIEFING`); 400 se inválido, se faltar ou sobrar o cliente, ou se `clienteId` for mal formado; 404 `cliente_invalido` se o cliente não for do escritório. Com `cliente` novo, cliente e projeto são criados na mesma transação: projeto inválido não deixa cliente gravado |
| `GET /api/projetos/{id}` | 200 `Projeto`; 404 `projeto_nao_encontrado` |
| `POST /api/projetos/{id}/avancar` | `{etapaAtual}` → 200 `Projeto`; 400 se `etapaAtual` não for um dos cinco códigos; 409 `etapa_desatualizada` se difere da gravada; 409 `ultima_etapa` em `OBRA`; 404 |

`Projeto` = `{id,nome,prazo,areaM2,etapa,cliente:{id,nome,email,telefone}}`. `etapa` usa os códigos acima. A ordem das etapas fica numa lista única (enum) no servidor.

## Regras de implementação

- **Avanço atômico:** `update projeto set etapa = :proxima where id = :id and escritorio_id = :esc and etapa = :atual`; 0 linhas e projeto existente = 409. A próxima etapa vem do enum, nunca do corpo (R2).
- **Validação:** nome e cliente até 120 caracteres após `trim`, e-mail até 254, telefone até 30; `areaM2` > 0 com até 2 casas; `prazo` data ISO; e-mail, se informado, com formato básico. Texto é gravado e devolvido como dado, nunca interpretado.
- `{id}` que não seja UUID em `GET` e `avancar` devolve 404 `projeto_nao_encontrado`, igual ao inexistente.
- Cliente de outro escritório em `POST /api/projetos` e projeto de outro escritório em `GET`/`avancar` devolvem 404 igual ao inexistente.

## Componentes

- **backend/**: pacotes `com.archmind.projetos` e `com.archmind.clientes` (controller e repositório com `JdbcTemplate`), usando o usuário logado da 002. Sem dependência nova.
- **frontend/**: telas `Projetos` (lista e formulário "Novo projeto" com seletor de cliente ou "Novo cliente"; ao criar com cliente novo, faz uma chamada só: `POST /api/projetos` com `cliente` embutido; `POST /api/clientes` fica para uso futuro e testes) e `Projeto` (`/projetos/:id`), no estilo do protótipo. A rota `/projetos` troca o "Em breve" pela lista; `areas.ts` não muda. Prazo vencido = data anterior a hoje e etapa diferente de `OBRA`. Rótulos das etapas em português num único arquivo da tela. Em 409 `etapa_desatualizada`, a tela recarrega o projeto e mostra a mensagem da spec.

## Testes

- **Servidor (JUnit + Testcontainers, na base da 002):** criar cliente e projeto, listar ordenado, abrir (C1); percorrer as cinco etapas, parar em `OBRA`, 409 com `etapaAtual` velha (C2); 401 sem sessão, e dois escritórios: o outro não vê, não abre, não avança e não usa cliente alheio (C3); validações e limites (e-mail 254, telefone 30); projeto inválido com cliente novo não cria cliente; `{id}` não-UUID dá 404; `clienteId` mal formado dá 400; `etapaAtual` fora da lista dá 400.
- **Tela (Playwright, `page.route`):** lista vazia e com itens, formulário com cliente novo e existente, erro de campo, página do projeto, avançar e mensagem de etapa desatualizada, nos tamanhos de computador e celular (C1, C2). Os prints de `screenshots/` saem de script temporário, apagado depois.
