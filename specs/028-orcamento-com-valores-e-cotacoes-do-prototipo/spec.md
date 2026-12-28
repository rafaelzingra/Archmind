# Spec: 028 - Orçamento com valores e Cotações do protótipo

**Branch:** `spec/028-orcamento-com-valores-e-cotacoes-do-prototipo` · **Data:** 2026-12-28 · **Origem:** Feature 028 da visão do produto

## Contexto e limites

Hoje ela marca o orçamento como enviado sem dizer quanto cobrou, e o aceite exige prazo e área na hora. O objetivo é registrar o valor por etapa, deixar o aceite com um clique e a tela como no protótipo.

**Fora de escopo:** gerar PDF ou enviar e-mail; formulário do Google (022).

**Decisões:** as do roadmap (valores em centavos e guardados enquanto preenche; aceite com um clique; prazo e área do projeto opcionais; lembrete vira tarefa para o dia seguinte; prazo do orçamento livre com o próximo dia útil sugerido; recusar discreto; "Editar" do pedido; "A definir") e as do [Grill](grill.md).

## Histórias

### US1 - Valores do orçamento (P1)

Como arquiteta, quero registrar o valor de cada etapa antes de enviar, para o valor acompanhar o pedido.

1. **Dado** pedido em "Novo", **então** mostra "Enviar orçamento até" com data livre já sugerindo o próximo dia útil, "Definir prazo" e o texto "Você recebe um aviso um dia antes do prazo".
2. **Dado** pedido em "Orçamento a enviar", **então** mostra o prazo ("Enviar até D", com "Mudar prazo"), quatro campos em reais (Levantamento e briefing, Estudo preliminar, Anteprojeto, Projeto executivo), o "Total" somado na hora e "Marcar como enviado".
3. **Dado** valores digitados, **quando** sai do campo, **então** são guardados no servidor; ao reabrir o pedido, voltam preenchidos (R1).
4. **Dado** total zero, **então** "Marcar como enviado" fica desabilitado, com a dica "Informe ao menos um valor" (R2).
5. **Dado** os valores e o total maior que zero, **quando** clica em "Marcar como enviado", **então** o pedido vai para "Aguardando o cliente".

### US2 - Depois de enviado (P1)

1. **Dado** pedido enviado, **então** mostra "Orçamento de R$ 12.000,00 enviado em 12 jan", a divisão por etapa em "Ver por etapa", "Cliente aceitou" e "Lembrar de retomar contato".
2. **Dado** "Cliente aceitou", **então** em um clique o pedido vai para "Aceitos", o projeto é criado (R3) e a tela mostra o recado "Projeto criado" e o botão "Ver projetos"; ela não é levada embora sozinha.
3. **Dado** "Lembrar de retomar contato", **então** cria a tarefa "Retomar contato com <nome>" para o dia seguinte, e o botão passa a "Está nas suas tarefas" (R4).
4. **Dado** pedido aceito, **então** mostra "Orçamento de R$ X aceito em D. O projeto já está na lista de projetos." e "Ver projetos" (abre o projeto criado).
5. **Dado** "Recusar", discreto, **então** pede confirmação e move para "Recusados", como hoje.

### US3 - Editar o pedido (P1)

1. **Dado** pedido aberto (Novo, a enviar ou aguardando), **quando** clica em "Editar", **então** abre janela (024) com assunto, mensagem, área, início, contato preferido, canal, e-mail e telefone; "Salvar" atualiza o pedido e mostra "Salvo".
2. **Dado** dado ainda não preenchido (assunto e mensagem de registro à mão, área, início, contato), **então** aparece "A definir".
3. **Dado** o projeto criado sem prazo ou área, **então** a tela do projeto mostra "Sem prazo definido" e "Área a definir", e "Editar dados" ganha prazo e área.

### US4 - Tela como no protótipo (P1)

1. **Dado** a tela, **então** o título é "Cotações e orçamentos", à esquerda os grupos "Pedidos novos", "Orçamento a enviar", "Aguardando o cliente" e "Aceitos" com contagem (Recusados recolhido, só quando há) e à direita o detalhe, com os textos, a ordem e a disposição de `cotacoes.png`.
2. **Dado** a linha do grupo, **então** mostra nome, assunto com área, e a frase de tempo ("Chegou há 2 horas", "Enviar até amanhã", "Sem resposta há 5 dias", "Aceito em 6 jan").

### US5 - Celular (P2)

1. **Dado** o celular, **então** grupos e detalhe ficam em coluna única, tocar num pedido leva ao detalhe, "Voltar aos pedidos" leva ao topo, com os campos de valor e os botões ao alcance do polegar.

### Casos de borda

- Falha ao carregar: mensagem geral. Sem pedidos: "Nenhum pedido ainda".
- Pedido que mudou em outra aba (409): "Este pedido mudou. Atualize a tela" e a lista recarrega. Pedido apagado (404): "Pedido não encontrado".
- Valor negativo, com mais de 2 casas ou acima do limite: erro no campo. Campo vazio vale zero.
- Pedido antigo, já enviado antes desta feature, não tem valores: mostra "Orçamento enviado em D" sem valor, e o aceite funciona.

## Regras

- **R1:** valores em centavos inteiros, de 0 a R$ 99.999.999,99 por etapa; o total é a soma e nunca é guardado.
- **R2:** só envia com total maior que zero; o servidor também recusa (400).
- **R3:** o projeto nasce com o nome de quem pediu, tipo e área do pedido e prazo vazio; o aceite não pede mais nada. Prazo e área vazios mostram "Sem prazo definido" e "Área a definir" onde hoje aparecem (projetos e painel); a agenda não lista projeto sem prazo.
- **R4:** o lembrete é uma tarefa comum (006), sem projeto, com o dia de amanhã. O "Está nas suas tarefas" vale enquanto a tela estiver aberta.
- **R5:** o próximo dia útil sugerido pula sábado e domingo; ela pode escolher qualquer data de hoje em diante.

## Interface

- **Referência:** protótipo, `cotacoes.png` (em `docs/prototipo/`).
- **Ações principais:** definir prazo, preencher valores, marcar como enviado, cliente aceitou, lembrar de retomar contato, editar, recusar.
- **Vazio, carregando e erro:** como nos casos de borda.
- **No celular:** US5.

## Como saber que ficou certo

- **C1:** prazo com data sugerida e texto do aviso; quatro valores com total ao vivo; envio bloqueado com total zero.
- **C2:** valores guardados ao sair do campo e vistos ao reabrir; enviado mostra "Orçamento de R$ X enviado em D".
- **C3:** "Cliente aceitou" cria o projeto sem pedir nada; "Ver projetos" abre o projeto; projeto sem prazo e sem área aparece com "Sem prazo definido" e "Área a definir" nas telas de projetos e no painel, e a agenda não o lista.
- **C4:** "Lembrar de retomar contato" cria a tarefa de amanhã uma única vez.
- **C5:** "Editar" salva os dados e troca "A definir" pelo valor.
- **C6:** grupos, textos e disposição iguais ao protótipo, no computador e no celular.
- **C7:** erros 400, 404 e 409 tratados como nos casos de borda.
