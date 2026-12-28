# Solutions: 008 - Contas a pagar e a receber

## Decisão

Mesmo desenho da 002, 003 e 006: Spring JDBC no servidor, React Router na tela, sessão por cookie. Uma tabela e uma chamada de listagem; totais, vencidas e próximos 7 dias saem da tela (R4). Enquadra-se em `docs/arquitetura.md`; não precisa de ADR.

## Dados

Migration `V<n>__contas.sql`, com `<n>` o próximo número livre depois de mesclar a `develop`:

- `conta(id uuid pk, escritorio_id fk, projeto_id fk null, serie_id uuid null, numero int null, total int null, tipo text check in ('PAGAR','RECEBER'), descricao text, valor_centavos bigint check > 0, vencimento date, baixa_em timestamptz null, criado_em)`. Baixada = `baixa_em` preenchida. `serie_id`, `numero` e `total` só servem para "parcela N de M".
- Índice em `conta(escritorio_id, vencimento)`.

## Contrato de API

Todas exigem sessão (401 sem ela) e papel titular (403 `sem_permissao` para equipe). O `escritorio_id` vem da sessão. Erros no formato da 002 (`{"erro":...}`; 400 com `campos`).

| Método e caminho | Corpo e resposta |
|---|---|
| `GET /api/contas` | 200 `[Conta]` ordenado por `vencimento`, depois `criado_em` |
| `POST /api/contas` | `{tipo, descricao, valorCentavos, vencimento, projetoId?, repeticao?}` com `repeticao` = `{modo: "PARCELADA"\|"MENSAL", quantidade}` (2 a 60) → 201 `[Conta]` com as criadas, em ordem; 400 se `tipo` inválido, descrição vazia ou longa, valor não inteiro ou menor que 1 ou acima de 999999999, `vencimento` inválido, `modo` ou `quantidade` inválidos, ou `PARCELADA` com valor menor que `quantidade` centavos; 404 `projeto_invalido` se o projeto não for do escritório |
| `PATCH /api/contas/{id}` | `{baixada: true\|false}` → 200 `Conta`; 400 se vier vazio ou não booleano; 404 `conta_nao_encontrada` |
| `DELETE /api/contas/{id}` | 204; 404 `conta_nao_encontrada` |

`Conta` = `{id, tipo, descricao, valorCentavos, vencimento, baixada, projeto, parcela}`; `projeto` = `{id, nome, cliente}` ou `null`; `parcela` = `{numero, total}` ou `null`; `vencimento` em ISO.

## Regras de implementação

- **Parcelas:** `PARCELADA`: `valorCentavos` é o total; cada parcela vale `total / n` (inteiro) e a última soma a sobra. `MENSAL`: cada conta vale `valorCentavos`. O vencimento `i` (0 a n-1) é o primeiro vencimento mais `i` meses, com o dia limitado ao último do mês (`plusMonths` do `LocalDate` a partir do primeiro, nunca encadeado). Sem `repeticao`: uma conta sem `parcela`. A criação é uma transação: tudo ou nada.
- **Validação:** descrição até 200 caracteres após `trim`; texto gravado e devolvido como dado.
- **Baixa idempotente:** baixar conta baixada mantém o `baixa_em` original; desfazer conta aberta não muda nada.
- **Papel:** `.requestMatchers("/api/contas/**").hasRole("TITULAR")` na lista de rotas do titular em `SegurancaConfig`; sem checagem solta no controller.
- `{id}` que não seja UUID, conta inexistente ou de outro escritório devolvem o mesmo 404. Projeto de outro escritório em `POST` devolve o mesmo 404 do inexistente. Toda consulta e todo `update`/`delete` leva `escritorio_id` da sessão no `where`; o nome do cliente vem de `projeto` e `cliente` filtrados pelo mesmo escritório.

## Componentes

- **backend/**: pacote `com.archmind.financeiro` (controller e repositório com `JdbcTemplate`) e a linha de papel em `SegurancaConfig`. Sem dependência nova.
- **frontend/**: tela `Financeiro` na rota `/financeiro` (troca o "Em breve"; `areas.ts` não muda), no estilo do protótipo. Uma chamada a `GET /api/contas` alimenta tudo; mês em `?mes=AAAA-MM` e aba em `?aba=receber|pagar`. Hoje, mês, vencidas (aberta e vencimento antes de hoje), próximos 7 dias e totais são calculados no navegador com datas locais, somando centavos inteiros; "R$" formatado por `Intl.NumberFormat('pt-BR')`. O campo de valor converte "1.234,56" para centavos por texto, sem `parseFloat`. Baixa atualiza o estado local com a resposta do `PATCH`; em 404 recarrega e mostra "Conta não encontrada". O formulário "Novo" carrega `GET /api/projetos` (003) e, depois de criar uma série, vai para o mês do primeiro vencimento.

## Testes

- **Servidor (JUnit + Testcontainers, na base da 003):** criar única, parcelada (sobra de centavos na última) e mensal, com e sem projeto; vencimentos a partir do dia 31 e 29 de fevereiro; baixar e desfazer (idempotência); excluir só uma da série (C1); 401 sem sessão, 403 equipe em cada método, e dois escritórios: o outro não vê, não altera, não exclui e não usa projeto alheio (C3); validações (descrição, valor 0 e acima do limite, vencimento, quantidade 1 e 61, `PARCELADA` com centavos insuficientes, `PATCH` vazio); `{id}` não-UUID dá 404.
- **Tela (Playwright, `page.route`):** totais de janeiro de 2027 do protótipo reproduzem 20.330 de saldo (C2), com relógio fixo; vencidas e próximos 7 dias; abas; navegar meses; criar única, parcelada e mensal, com erro de campo; converter "1.234,56"; baixar e desfazer; excluir; 404 ao baixar; equipe sem acesso ao menu nem à rota; tamanhos de computador e celular. Os prints de `screenshots/` saem de script temporário, apagado depois.
