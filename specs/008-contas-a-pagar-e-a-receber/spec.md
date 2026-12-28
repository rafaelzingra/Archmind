# Spec: 008 - Contas a pagar e a receber

**Branch:** `spec/008-contas-a-pagar-e-a-receber` · **Data:** 2026-12-28 · **Origem:** Feature 008 da visão do produto

## Contexto e limites

Hoje não há como saber com segurança o que venceu, o que falta receber de cada projeto e como o mês vai fechar. Esta feature cria a tela "Financeiro": contas a pagar e parcelas a receber, com ou sem projeto, baixa e desfazer a baixa, vencidas, vencimentos próximos e saldo previsto do mês. Quem usa: só o titular (feature 002 já limita a área "Financeiro" ao titular na tela; aqui a API também). Depende da 003, já entregue (projetos e clientes).

**Fora de escopo:** nota fiscal (017; a tela não tem botão "Emitir nota fiscal"); conexão com banco, boleto ou Pix; cobrança automática do cliente; contabilidade; editar uma conta; juros e multa; categorias; anexos; avisos de vencimento (007).

**Decisões:** da visão do produto: só o titular vê e altera o financeiro, também na API; valores em reais, guardados em centavos; conta mensal e parcelas são criadas de uma vez (suposição). Do Grill: uma conta é a pagar ou a receber, com descrição, valor, vencimento e projeto opcional; "baixa" é pagar ou receber; o saldo previsto é do mês do vencimento; "hoje" é o dia do navegador.

## Histórias

### US1 - Registrar uma conta (P1)

Como titular, quero registrar uma conta a pagar ou a receber, para não depender da memória.

1. **Dado** o botão "Novo" em "Financeiro", **quando** informo tipo (a receber ou a pagar), descrição, valor em reais e vencimento, **então** a conta é criada em aberto e aparece na aba do tipo, no mês do vencimento.
2. **Dado** o formulário, **quando** escolho um projeto (opcional, entre os do escritório), **então** a conta mostra o projeto e o nome do cliente dele; sem projeto, mostra só a descrição.
3. **Dado** descrição vazia, valor zero ou inválido, ou vencimento ausente, **quando** envio, **então** vejo o erro ao lado do campo e nada é salvo.

### US2 - Parcelas e conta mensal (P1)

Como titular, quero criar de uma vez as parcelas de um projeto ou uma conta que se repete todo mês, para não digitar uma a uma.

1. **Dado** "Parcelado" com quantidade N (2 a 60), valor total e primeiro vencimento, **quando** envio, **então** surgem N contas, uma por mês, com "parcela 1 de N" a "parcela N de N"; o total é dividido em centavos e a sobra de centavos vai para a última parcela.
2. **Dado** "Todo mês" com N meses e valor, **quando** envio, **então** surgem N contas com o mesmo valor, uma por mês, numeradas como as parcelas.
3. **Dado** primeiro vencimento no dia 31 (ou 29 e 30 em mês curto), **quando** as contas são criadas, **então** cada uma vence no mesmo dia do mês ou, se o mês não tiver esse dia, no último dia dele; um mês curto não encurta os seguintes.
4. **Dado** valor total que não dê ao menos 1 centavo por parcela, **quando** envio, **então** vejo erro no valor e nada é criado.

### US3 - Dar baixa e desfazer (P1)

Como titular, quero marcar uma conta como paga ou recebida, para saber o que ainda falta.

1. **Dado** uma conta a receber em aberto, **quando** clico em "Registrar recebimento", **então** ela fica "Recebida"; a conta a pagar tem "Registrar pagamento" e fica "Paga".
2. **Dado** uma conta com baixa, **quando** clico em "Desfazer baixa", **então** ela volta a "Em aberto" (ou "Em atraso", se já venceu).
3. **Dado** uma conta aberta com vencimento anterior a hoje, **quando** vejo a lista, **então** ela aparece "Em atraso".

### US4 - Ver o mês e o saldo previsto (P1)

Como titular, quero ver o que venceu, o que vence logo e como o mês fecha, para decidir com segurança.

1. **Dado** a tela "Financeiro", **quando** abro, **então** vejo o mês de hoje e cinco totais do mês, por vencimento: Recebido, A receber (em aberto), Pago, A pagar (em aberto) e Saldo previsto = Recebido + A receber - Pago - A pagar.
2. **Dado** as abas "A receber" e "A pagar", **quando** alterno, **então** vejo as contas do mês daquele tipo por vencimento, cada uma com descrição ou cliente, projeto e parcela, vencimento, valor, estado e a ação de baixa.
3. **Dado** "Mês anterior" e "Próximo mês", **quando** uso, **então** a lista e os totais mudam para aquele mês; "Hoje" volta ao mês atual.
4. **Dado** contas abertas, **quando** abro a tela, **então** um resumo, de qualquer mês, mostra quantas e quanto estão vencidas (a pagar e a receber) e quantas vencem nos próximos 7 dias contando hoje.
5. **Dado** um mês sem contas no tipo, **quando** vejo a aba, **então** vejo "Nenhuma conta neste mês".

### US5 - Excluir uma conta (P2)

Como titular, quero excluir uma conta lançada por engano.

1. **Dado** uma conta, **quando** clico em "Excluir" e confirmo, **então** ela some da lista e dos totais; as outras parcelas da mesma série ficam.

### Casos de borda

- **Campo valor (gramática):** a vírgula é o separador decimal, com 1 ou 2 casas; o ponto só separa milhar (grupos de 3 dígitos); "R$" e espaços nas pontas são ignorados; máximo R$ 9.999.999,99. Exceção: um único ponto seguido de exatamente 2 dígitos e sem vírgula ("1234.56") é decimal. Aceitas: "1234" (1.234,00), "1.234" (1.234,00), "1.234,56", "1234,5" (1.234,50), "1234.56", "1.23" (1,23), "0,01", "R$ 1.234,56". Rejeitadas (erro no campo): vazio, "0", "0,00", "-5", "1,234" (3 casas decimais), "1.2345", "12.34.56", "1,2,3", "1.234,567", "abc", "1e3", acima do máximo.
- Vencimento no passado é aceito (conta já vencida ou já paga: dá-se a baixa depois).
- Baixa ou exclusão de conta que não existe mais: "Conta não encontrada" e a lista atualiza.
- A baixa não muda o mês do saldo: o total é sempre do mês do vencimento.
- Usuário da equipe: a área não aparece no menu, a rota `/financeiro` redireciona como as outras áreas do titular e a API devolve 403.

## Regras

- **R1:** toda conta pertence ao escritório da sessão, nunca vindo da tela; o projeto vinculado tem de ser do mesmo escritório (`docs/arquitetura.md`).
- **R2:** só o titular acessa qualquer rota de contas; equipe recebe 403 (`docs/arquitetura.md`, limite de dados).
- **R3:** valor em centavos inteiros, maior que zero; descrição até 200 caracteres após remover espaços das pontas.
- **R4:** "hoje" e a janela de 7 dias são do navegador; os totais saem das contas devolvidas pela API, sem cópia do estado no servidor.
- **R5:** `docs/visao-do-produto.md` e `metodo/` não mudam nesta feature.

## Interface

- **Referência:** protótipo navegável, tela "Financeiro", sem o botão "Emitir nota fiscal"; os dados dele são exemplos. Acréscimos deliberados: navegação de mês e o resumo de vencidas e vencimentos próximos, que o protótipo não mostra.
- **Ações principais:** novo, trocar aba, trocar mês, registrar recebimento ou pagamento, desfazer baixa, excluir.
- **Vazio, carregando e erro:** "Nenhuma conta neste mês"; "Carregando..."; erro de campo ao lado do campo; falha do servidor em "Algo deu errado. Tente de novo".
- **No celular:** totais em grade de duas colunas, contas em cartões, sem rolagem horizontal.

## Como saber que ficou certo

- **C1:** criar (única, parcelada e mensal, com e sem projeto), baixar, desfazer e excluir funcionam (US1, US2, US3, US5).
- **C2:** totais do mês, vencidas e próximos 7 dias batem com as contas; "Saldo previsto" do protótipo (5.400 + 21.400 - 620 - 5.850 = 20.330) é reproduzido em teste (US4).
- **C3:** sem sessão, 401; equipe, 403 em todas as rotas; conta ou projeto de outro escritório, 404 (R1, R2).
- **C4:** `./mvnw verify` e `npm run test` passam; prints em `screenshots/`, no computador e no celular (US4).
- **C5:** o CI do PR fica verde.
