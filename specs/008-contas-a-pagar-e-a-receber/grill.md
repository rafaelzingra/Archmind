# Grill: 008 - Contas a pagar e a receber

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** a 003 está entregue: tabelas `projeto` e `cliente` (V3), usadas no vínculo opcional e para mostrar o cliente. A 002 também: sessão, papéis e a área "Financeiro" (só titular, "Em breve") em `areas.ts`; `SegurancaConfig` concentra as regras de papel da API (hoje só `/api/equipe/**`). Esta feature troca o "Em breve" pela tela e acrescenta `/api/contas/**` à regra de titular. A migration usa o próximo número livre depois de mesclar a `develop` (a 007 também cria migration e edita `SegurancaConfig`; conflito esperado).
- **Insumos externos:** nenhum. Os dados do protótipo são exemplos; as contas reais o titular cadastra pelo sistema.

## Perguntas

### Q1 - Um registro para pagar e receber, ou dois?

- **A (recomendada):** uma tabela `conta` com tipo (pagar ou receber). Os dois têm o mesmo ciclo (aberta, baixada) e a mesma conta de saldo.
- **B:** duas tabelas.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (código e testes duplicados).

### Q2 - Como criar parcelas e conta mensal "de uma vez"?

- **A (recomendada):** o servidor cria N contas independentes ligadas por uma série (só para numerar "parcela 2 de 4"). Parcelado divide o total; mensal repete o valor. Cada conta se baixa e se exclui sozinha. Vale para pagar e receber.
- **B:** só parcelas, sem mensal.
- **C:** uma regra de recorrência que gera contas sob demanda.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (a visão cita os dois), C (agendador e estado a mais; a visão diz "criadas de uma vez").

### Q3 - Como dividir centavos e tratar dia 31?

- **A (recomendada):** divisão inteira, sobra de centavos na última parcela; cada vencimento é calculado a partir do primeiro (dia 31 em fevereiro vira 28 ou 29, e março volta a 31).
- **B:** sobra na primeira; vencimento encadeado do anterior (o dia derivaria para 28).
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (a sobra na primeira é só convenção; o dia derivando é erro real).

### Q4 - O saldo previsto é de que período?

- **A (recomendada):** do mês navegado, por data de vencimento. Recebido + A receber - Pago - A pagar, como no protótipo (conferido com os números dele). Vencidas de meses anteriores aparecem no resumo, não no saldo do mês atual.
- **B:** por data de baixa (regime de caixa).
- **C:** acumulado, incluindo atrasados de meses anteriores.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (o protótipo soma o que ainda vai vencer), C (mistura meses; o resumo de vencidas cobre isso).

### Q5 - Quem calcula os totais e "hoje"?

- **A (recomendada):** o navegador, a partir de uma chamada que devolve as contas (mesmo padrão da 006); o servidor não depende de fuso. A baixa grava um instante do servidor, sem influência nos totais.
- **B:** o servidor, com endpoint de resumo e fuso fixo.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (fuso fixo; segunda fonte da regra de soma).

### Q6 - Editar entra?

- **A (recomendada):** baixa, desfazer e excluir entram; editar não. Conta errada se exclui e recria; o protótipo não mostra edição.
- **B:** editar descrição, valor e vencimento.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (feature maior; editar parcela de série levanta regra nova).

### Q7 - Quem aparece como contraparte?

- **A (recomendada):** só o projeto opcional, que traz o cliente; sem fornecedor cadastrado. A descrição livre cobre "Aluguel", "Impressão de pranchas".
- **B:** cadastro de fornecedores.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (cadastro que a visão não pede).

### Q8 - Qual a janela de "vence nos próximos dias"?

- **A (recomendada):** 7 dias, contando hoje.
- **B:** 30 dias.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (o mês já aparece na lista).

## Riscos

- **K1:** a API devolve todas as contas, inclusive antigas já baixadas. Tratado: volume de um escritório pequeno é baixo; filtrar por período vira ajuste se pesar.
- **K2:** erro de arredondamento em dinheiro. Tratado: tudo em centavos inteiros (o servidor em `long`, a tela converte "1.234,56" por texto, sem ponto flutuante).
- **K3:** vazamento do financeiro para a equipe. Tratado: regra no `SegurancaConfig` e teste de 403 em todas as rotas.
