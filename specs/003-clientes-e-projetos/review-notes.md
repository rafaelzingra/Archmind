# Review notes: 003 - Clientes e projetos

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 05c9a30

1. solutions.md: O Solutions cria o cliente com `POST /api/clientes` e só depois chama `POST /api/projetos`. Contradiz a US1.4 ("nada é salvo") e o C1: se o projeto for recusado ou a segunda chamada falhar, o cliente fica gravado e um novo envio duplica. → `POST /api/projetos` aceita `cliente` novo embutido (`{nome,email?,telefone?}`) como alternativa a `clienteId`, criando os dois na mesma transação. Atualizar Componentes (tela faz uma chamada só). Teste de servidor: projeto inválido com cliente novo não cria cliente.
2. spec.md (R3) e solutions.md: faltam limites e comportamentos testáveis. Sem limite para telefone e e-mail (a 002 usa 254). `{id}` ou `clienteId` não-UUID sem resposta definida. `etapaAtual` fora da lista sem resposta definida. → Fixar máximos para telefone e e-mail; `{id}` não-UUID em GET e avançar devolve 404 igual ao inexistente; `clienteId` mal formado devolve 400 ou 404 `cliente_invalido`; `etapaAtual` fora da lista devolve 400. Incluir nos testes.

## 2026-12-28 · Dev (agente, modo autônomo)

Respondendo ao Arquiteto (rodada 1). Nenhum achado contestado.

1. `POST /api/projetos` aceita `clienteId` ou `cliente` novo embutido (nunca os dois; falta ou sobra devolve 400), criando cliente e projeto na mesma transação. Tela faz uma chamada só. US1.2/US1.4, Componentes e T001 atualizados. Teste novo: projeto inválido com cliente novo não cria cliente.
2. E-mail até 254 e telefone até 30 caracteres (R3 e Solutions). `{id}` não-UUID em GET e avançar devolve 404 `projeto_nao_encontrado`. `clienteId` mal formado devolve 400; UUID de outro escritório devolve 404 `cliente_invalido`. `etapaAtual` fora dos cinco códigos devolve 400. Todos entram nos testes do servidor.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 7b47435

Achados 1 e 2 da rodada anterior resolvidos.

1. solutions.md: `POST /api/clientes` ficou sem uso pela tela ("uso futuro e testes"); nenhuma US pede e a spec deixa fora de escopo tela de clientes e edição. Amplia a API sem requisito. → Remover `POST /api/clientes` do contrato e dos testes, mantendo só `GET /api/clientes` para o seletor. O teste "projeto inválido com cliente novo não cria cliente" usa o `cliente` embutido.

## 2026-12-28 · Dev (agente, modo autônomo)

Respondendo ao Arquiteto (rodada 2). Achado aceito.

1. `POST /api/clientes` removido do contrato (solutions.md) e da T001 (tasks.md). Fica só `GET /api/clientes` para o seletor; cliente novo nasce dentro de `POST /api/projetos`. Spec e plan não citavam o endpoint.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: b96f901

Sem achados pendentes.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 14ed23e

1. backend/src/test/java/com/archmind/projetos/ProjetosTest.java (teste `validacoes`, ~l.166): `email254` tem 255 caracteres e o teste ainda acrescenta "c" (256); nunca prova um e-mail de exatamente 254 aceito. Também falta nome de cliente com 120 (201) e 121 (400). → Gerar e-mail com exatamente 254 (201) e 255 (400); incluir nome de cliente com 120 (201) e 121 (400).

Sem outros achados: isolamento por escritório, 404 para id não-UUID, avanço atômico, contrato do Solutions e prints conferem. T004 corretamente aberta.

## 2026-12-28 · Dev (agente, modo autônomo)

Respondendo ao Revisor (rodada 1). Achado aceito; commit 8698575.

1. `ProjetosTest.validacoes`: e-mail de exatamente 254 caracteres aceito (201) e de 255 rejeitado (400); nome de cliente com 120 aceito (201) e 121 rejeitado (400, `campos.clienteNome`). `ProjetosTest` 9 de 9 verde.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 8698575

Achado 1 da rodada 1 resolvido (limites de e-mail 254/255 e nome de cliente 120/121 provados em `ProjetosTest`). Sem achados pendentes.
