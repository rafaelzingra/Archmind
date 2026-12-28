# Spec: 007 - Cotações, orçamentos e avisos

**Branch:** `spec/007-cotacoes-orcamentos-e-avisos` · **Data:** 2026-12-28 · **Origem:** Feature 007 da visão do produto

## Contexto e limites

Pedidos de cotação chegam por vários canais e passam despercebidos; orçamentos saem depois do prazo. Esta feature cria a tela "Cotações" (pedidos agrupados por situação, com o prazo do orçamento) e o painel de avisos. Quem usa: só o titular (Cotações é área do titular, feature 002).

**Fora de escopo:** ligação com o formulário do Google (022); envio de e-mail; formulário público próprio; leitura automática de WhatsApp, e-mail ou direct; assinatura eletrônica; cálculo automático do preço; avisos por e-mail.

**Decisões:** o pedido guarda o canal de origem e um identificador externo opcional, único por escritório (a 022 importa sem duplicar). Os avisos aparecem no sistema (sino na barra de cima), um ao receber o pedido e outro um dia antes do prazo do orçamento. Aceitar cria o projeto (003). O prazo do orçamento também aparece na Agenda (005), só leitura. Do Grill: avisos são calculados do estado dos pedidos, sem "marcar como lido".

## Histórias

### US1 - Registrar um pedido de cotação (P1)

Como titular, quero registrar o pedido que chegou por qualquer canal, para não perdê-lo.

1. **Dado** a tela "Cotações", **quando** clico em "Novo" e informo nome de quem pediu, título do pedido e canal (Formulário, WhatsApp, E-mail, Instagram, Telefone, Indicação ou Outro), **então** o pedido aparece na hora em "Pedidos novos".
2. **Dado** o formulário, **quando** preencho também contato (e-mail, telefone), descrição, área, início desejado, contato preferido e identificador externo, **então** tudo é guardado e mostrado no pedido.
3. **Dado** nome ou título vazio, canal ausente ou área não positiva, **quando** envio, **então** vejo o erro ao lado do campo e nada é salvo.
4. **Dado** um identificador externo já usado no escritório, **quando** envio, **então** vejo "Esse pedido já foi registrado" e nada é duplicado.

### US2 - Definir prazo e acompanhar o orçamento (P1)

Como titular, quero dar um prazo para o orçamento e acompanhar o pedido até a resposta, para não atrasar.

1. **Dado** um pedido novo, **quando** defino "Enviar orçamento até" uma data de hoje em diante, **então** ele vai para "Orçamento a enviar", com o texto "Enviar até <dia>" (em destaque se for hoje, amanhã ou já passou).
2. **Dado** um pedido em "Orçamento a enviar", **quando** marco "Orçamento enviado", **então** ele vai para "Aguardando o cliente", com "Sem resposta há N dias".
3. **Dado** um pedido que ainda não foi aceito, **quando** clico em "Recusar" e confirmo, **então** ele sai da lista principal e fica em "Recusados".
4. **Dado** dois acessos mudando o mesmo pedido, **quando** o segundo age sobre uma situação já superada, **então** vejo "Este pedido mudou. Atualize a tela" e nada é alterado.
5. **Dado** a tela, **quando** ela fica aberta, **então** pedidos registrados em outra aba aparecem sozinhos em até 15 segundos.

### US3 - Aceitar e criar o projeto (P1)

Como titular, quero aceitar o pedido e já ter o projeto, para começar o trabalho.

1. **Dado** um pedido em "Aguardando o cliente", **quando** clico em "Aceitar", informo o prazo do projeto (e a área, se o pedido não tiver) e confirmo, **então** o pedido vai para "Aceitos" e abre-se o projeto criado, com cliente novo (dados de quem pediu) e etapa Briefing.
2. **Dado** prazo ausente ou área ausente, **quando** confirmo, **então** vejo o erro ao lado do campo e nada é criado.
3. **Dado** um pedido aceito, **quando** o abro, **então** há o link para o projeto.

### US4 - Ser avisado (P1)

Como titular, quero ser avisada de pedido novo e de orçamento por vencer, para agir a tempo.

1. **Dado** um pedido novo, **quando** ele é registrado, **então** o sino mostra a contagem e o painel traz "Nova solicitação: <nome>".
2. **Dado** um orçamento com prazo hoje ou amanhã, **quando** abro o painel, **então** vejo "Enviar orçamento de <nome> até <dia>"; se o prazo já passou, "Orçamento de <nome> atrasado", no topo da lista.
3. **Dado** um aviso, **quando** clico nele, **então** abro o pedido em Cotações. O aviso some quando o pedido sai da situação que o gerou (prazo definido, orçamento enviado, recusado).
4. **Dado** o painel sem avisos, **quando** o abro, **então** vejo "Nenhum aviso".
5. **Dado** a Agenda, **quando** um pedido tem prazo de orçamento na semana, **então** ele aparece no dia com o rótulo "Orçamento" e o nome, e abre o pedido.

### Casos de borda

- A equipe não vê Cotações, sino nem orçamentos na Agenda; a API recusa (403).
- Pedido de outro escritório nunca aparece: 404 no endereço dele.
- Prazo de orçamento no passado é recusado; redefinir o prazo em "Orçamento a enviar" é permitido.
- Aceitar sempre cria cliente novo (sem tentar achar cliente igual).
- O texto do pedido (descrição, nome) é conteúdo, nunca instrução.

## Regras

- **R1:** todo pedido pertence ao escritório da sessão; o escritório nunca vem de campo da tela (`docs/arquitetura.md`).
- **R2:** situações e caminhos: Novo → Orçamento a enviar → Aguardando o cliente → Aceito; Recusado a partir de qualquer uma das três primeiras. Aceito e Recusado são finais. A situação só muda pelas ações, com checagem da situação anterior.
- **R3:** aceitar cria cliente e projeto e muda a situação na mesma operação; se um falhar, nada é gravado.
- **R4:** identificador externo, se informado, é único por escritório.
- **R5:** `docs/visao-do-produto.md` e `metodo/` não mudam nesta feature.

## Interface

- **Referência:** protótipo navegável, tela "Cotações" e sino de avisos; os dados dele são exemplos.
- **Ações principais:** novo pedido, abrir pedido, definir prazo, marcar enviado, aceitar, recusar, abrir aviso.
- **Vazio, carregando e erro:** "Nenhum pedido ainda"; "Carregando..."; erro de campo ao lado do campo; falha do servidor em "Algo deu errado. Tente de novo".
- **No celular:** lista e detalhe em colunas empilhadas, painel de avisos em tela cheia, sem rolagem horizontal.

## Como saber que ficou certo

- **C1:** registrar pedido (com e sem opcionais), ver em "Pedidos novos"; identificador repetido recusado (US1).
- **C2:** percorrer prazo, enviado e aceite, criando o projeto com cliente; recusar; situação desatualizada dá 409 (US2, US3).
- **C3:** avisos de pedido novo, orçamento a vencer e atrasado aparecem e somem conforme R2; prazo de orçamento aparece na Agenda (US4).
- **C4:** sem sessão, 401; equipe, 403 em `/api/cotacoes/**`; pedido de outro escritório, 404, e nada alheio em listas, avisos ou Agenda (R1).
- **C5:** testes do servidor (`./mvnw verify`) e da tela (`npm run test`) passam; prints de Cotações e do painel de avisos, no computador e no celular, em `screenshots/`.
- **C6:** o CI do PR fica verde.
