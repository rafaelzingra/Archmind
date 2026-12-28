# Review notes: 003 - Clientes e projetos

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 05c9a30

1. solutions.md: O Solutions cria o cliente com `POST /api/clientes` e só depois chama `POST /api/projetos`. Contradiz a US1.4 ("nada é salvo") e o C1: se o projeto for recusado ou a segunda chamada falhar, o cliente fica gravado e um novo envio duplica. → `POST /api/projetos` aceita `cliente` novo embutido (`{nome,email?,telefone?}`) como alternativa a `clienteId`, criando os dois na mesma transação. Atualizar Componentes (tela faz uma chamada só). Teste de servidor: projeto inválido com cliente novo não cria cliente.
2. spec.md (R3) e solutions.md: faltam limites e comportamentos testáveis. Sem limite para telefone e e-mail (a 002 usa 254). `{id}` ou `clienteId` não-UUID sem resposta definida. `etapaAtual` fora da lista sem resposta definida. → Fixar máximos para telefone e e-mail; `{id}` não-UUID em GET e avançar devolve 404 igual ao inexistente; `clienteId` mal formado devolve 400 ou 404 `cliente_invalido`; `etapaAtual` fora da lista devolve 400. Incluir nos testes.
