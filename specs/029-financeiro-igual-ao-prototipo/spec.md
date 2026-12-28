# Spec: 029 - Financeiro igual ao protótipo

**Branch:** `spec/029-financeiro-igual-ao-prototipo` · **Data:** 2026-12-28 · **Origem:** Feature 029 da visão do produto

## Contexto e limites

A tela mostra blocos e botões que o protótipo não tem, e a conta não diz de quem ou para quem é. O objetivo é deixar a tela como `financeiro.png` e dar à conta o campo de quem ou para quem.

**Fora de escopo:** nota fiscal (031); cobrança e pagamento pelo sistema.

**Decisões:** as do roadmap (campo novo com fallback para contas antigas; resumo de vencidas sai da tela; parcelar e repetir continuam no formulário; troca de mês discreta ao lado do título) e as do [Grill](grill.md).

## Histórias

### US1 - Conta com quem ou para quem (P1)

Como arquiteta, quero informar de quem recebo ou a quem pago, para a lista dizer com clareza de quem é cada conta.

1. **Dado** o formulário "Novo" de conta, **então** pede "De quem" (a receber) ou "Para quem" (a pagar) e "Do que se trata", além de valor, vencimento, repetição e projeto como hoje; "De quem" e "Para quem" são obrigatórios no formulário (R1).
2. **Dado** conta antiga sem esse campo, **então** a lista mostra o cliente do projeto ou, sem projeto, a descrição (R1).

### US2 - Tela do mês (P1)

1. **Dado** que abre a tela, **então** ela mostra o mês atual como título (ex.: "Janeiro de 2027"), os cinco totais (Recebido, A receber, Pago, A pagar, Saldo previsto), o seletor "A receber" e "A pagar" e a lista do mês; não há o resumo de vencidas nem de próximos vencimentos.
2. **Dado** o título, **então** ao lado dele há setas discretas de mês anterior e próximo; fora do mês atual aparece também "Hoje". O mês e a aba continuam na URL (`mes`, `aba`), e o aviso de conta vencida abre o mês certo.
3. **Dado** mês sem conta do tipo escolhido, **então** mostra "Nenhuma conta neste mês".

### US3 - Linha da conta (P1)

1. **Dado** uma conta, **então** a linha mostra o nome de quem ou para quem, o "do que se trata" (projeto e "parcela X de Y"; sem projeto, a descrição), "Vence D mmm", a situação (Em aberto, Em atraso, Recebida ou Paga), o valor e uma ação (R2).
2. **Dado** conta em aberto, **então** a ação é "Registrar recebimento" (a receber) ou "Marcar como paga" (a pagar), e a conta passa a Recebida ou Paga.
3. **Dado** conta baixada, **então** a ação é "Desfazer", em texto discreto como no protótipo, e a conta volta a Em aberto ou Em atraso.
4. **Dado** a linha, **então** "Excluir" continua existindo, só como texto discreto, sem botão de destaque, com confirmação como hoje.

### US4 - Celular (P2)

1. **Dado** o celular, **então** os totais e a linha ficam em coluna única, com a ação ao alcance do polegar.

### Casos de borda

- Falha ao carregar: mensagem geral. Conta apagada em outra aba (404): "Conta não encontrada" e a lista recarrega.
- "De quem" ou "Para quem" com mais de 120 caracteres: erro no campo.
- Parcelas e repetição herdam o mesmo "De quem" ou "Para quem".

## Regras

- **R1:** o nome mostrado é, nesta ordem, o campo de quem ou para quem, o cliente do projeto, a descrição. A API aceita conta sem o campo (compatível com as antigas); só o formulário o exige.
- **R2:** a baixa e o desfazer são os de hoje; nenhuma regra de totais muda.

## Interface

- **Referência:** protótipo, `financeiro.png` (em `docs/prototipo/`). A linha "Emitir nota fiscal" do protótipo é da 031 e não entra aqui.
- **Ações principais:** novo (botão do topo, já existe), trocar de mês, alternar aba, registrar recebimento, marcar como paga, desfazer baixa.
- **Vazio, carregando e erro:** como nos casos de borda.
- **No celular:** US4.

## Como saber que ficou certo

- **C1:** conta criada com "De quem" aparece com esse nome; conta antiga mostra o cliente do projeto ou a descrição.
- **C2:** a tela abre no mês atual com título, cinco totais, seletor e lista, sem o resumo de vencidas; a troca de mês e a aba ficam na URL.
- **C3:** linha com nome, do que se trata, vencimento, situação, valor e a ação certa por tipo; baixar e desfazer atualizam totais e situação.
- **C4:** o aviso de conta vencida abre o mês e a aba da conta.
- **C5:** erros 404 e 400 tratados como nos casos de borda; no "Novo", "De quem/Para quem" vazio bloqueia o envio, mais de 120 caracteres mostra erro e o corpo enviado leva `contraparte`.
- **C6:** asserções do Playwright. Celular: totais e linha em coluna única, sem rolagem horizontal, botão da ação visível e clicável. Computador: título do mês, cinco totais e seletor na ordem do protótipo. A comparação visual com `financeiro.png` é validação manual.
