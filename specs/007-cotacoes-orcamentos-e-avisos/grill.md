# Grill: 007 - Cotações, orçamentos e avisos

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** a 003 está entregue (cliente, projeto, criação transacional) e a 005 também (`GET /api/agenda`, tela `Agenda`). A área "Cotações" já existe no menu da 002, só do titular, hoje como "Em breve" (`areas.ts`); esta feature troca isso pela tela real. A 022 depende desta e não é pré-requisito.
- **Insumos externos:** nenhum. O formulário do Google é da 022; aqui o pedido é digitado pela titular. Nenhuma conta ou credencial necessária.

## Perguntas

### Q1 - Quais situações tem o pedido?

- **A (recomendada):** Novo, Orçamento a enviar, Aguardando o cliente, Aceito e Recusado, como os grupos do protótipo mais o recusado, que fecha o ciclo.
- **B:** só os quatro grupos do protótipo, sem recusar.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (pedido perdido ficaria para sempre na lista).

### Q2 - Os avisos são gravados ou calculados?

- **A (recomendada):** calculados na consulta a partir da situação e do prazo; somem sozinhos quando o pedido é tratado. Sem "lido", sem tabela, sem fila.
- **B:** tabela de avisos com marcar como lido.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (mais estado a sincronizar; só vale quando houver outros tipos de aviso e e-mail).

### Q3 - Com quanta antecedência avisar do prazo?

- **A (recomendada):** um dia antes (o protótipo diz "Você recebe um aviso um dia antes do prazo"): aviso a partir de amanhã, e "atrasado" depois do prazo.
- **B:** configurável.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (configuração não foi pedida).

### Q4 - Como a tela fica sabendo de pedido novo "na hora"?

- **A (recomendada):** consulta periódica a cada 15 s, parada com a aba escondida (padrão da 004). Sem WebSocket nem serviço novo.
- **B:** push em tempo real.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (exige infraestrutura que a arquitetura não prevê para uma pessoa).

### Q5 - O que o aceite cria?

- **A (recomendada):** cliente novo (nome, e-mail, telefone do pedido) e projeto (nome = título, prazo e área informados no aceite, área do pedido como sugestão), na mesma transação, usando as regras da 003.
- **B:** exigir escolher cliente existente.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (mais passos; a 003 não busca cliente duplicado, então cliente repetido pode ocorrer, aceito por ora).

### Q6 - Quem acessa?

- **A (recomendada):** só o titular, como no mapa de áreas da 002; avisos e prazos na Agenda também só para ele.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: equipe também (contradiz `areas.ts`).

### Q7 - Prazo no passado e identificador repetido?

- **A (recomendada):** prazo de orçamento de hoje em diante; identificador repetido devolve 409 em vez de duplicar nem sobrescrever.
- **B:** aceitar passado; atualizar o pedido existente.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (a 022 decide se quer atualizar; aqui só evita duplicar).

## Riscos

- **K1:** dois acessos agindo no mesmo pedido. Tratado: toda mudança confere a situação anterior (409).
- **K2:** aceite criando só metade. Tratado: transação única (R3).
- **K3:** texto vindo de canais externos tratado como instrução. Tratado: só guardado e exibido como texto.
