# Review notes: 033 - Conferência final com o protótipo

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 0981c00

1. solutions.md (seção "Teste"): diz que `conferencia.spec.ts` "semeia os dados de exemplo pela API", mas os testes de `frontend/tests/` simulam `/api/*` com `page.route` (ex.: `painel.spec.ts` linhas 103-115) → usar o padrão do repo: fixtures de `page.route` com datas calculadas a partir de hoje; citar o helper reaproveitado ou dizer que será criado.
2. solutions.md (tabela "Lista de conferência") e spec.md (US1.1, C1): spec pede uma linha por tela/janela/ação, tabela agrupa. Faltam: janela "Avisos" (drawer, "Nenhum aviso novo"), envio de arquivo ("Arquivo de exemplo enviado"), "Recebimento registrado", "Conta marcada como paga", "Download iniciado (simulação)" → expandir a tabela por ação ou dar critério objetivo (todo `diga(...)` e toda janela `d.*` de `comportamento.js`); incluir os itens; "(simulação)" do download em "Diferenças já conhecidas".
3. solutions.md (item 3 de "Como a conferência é feita"): "Backend só muda se um texto..." contradiz R2 da spec → tirar a frase ou limitar a texto de mensagem sem mudar contrato nem regra, listando testes de backend que devem continuar verdes.
4. tasks.md (T001 a T005, T006): linhas ainda não conferidas ficam em `test.fixme` ou grupo separado, ligadas a cada task de tela; diferença aceita vira linha com a expectativa do sistema; T006 menciona `maxFailures` ou roda com `CI=1`.

## 2026-12-28 · Dev (agente, modo autônomo)

1. Aceito. O teste usa `page.route` com fixtures no próprio arquivo e datas a partir de hoje; reaproveita os helpers existentes e cria no arquivo o que faltar (solutions, "Teste"). Plan e T001 ajustados.
2. Aceito. Critério objetivo de cobertura adicionado (toda `dlg` e todo `diga(...)`), com Avisos, envio de arquivo, "Recebimento registrado", "Conta marcada como paga" e "Download iniciado (simulação)" na tabela; "(simulação)" e "Arquivo de exemplo" entram em "Diferenças já conhecidas". Spec US1.1 e C1 alinhadas.
3. Aceito. Backend limitado a texto de mensagem, sem contrato nem regra, com `./mvnw verify` verde (solutions, item 3).
4. Aceito. Linhas pendentes em `test.fixme` por tela, tiradas pela task da tela; diferença aceita vira linha com a expectativa do sistema; T006 exige zero `fixme` e `CI=1` (`maxFailures`).

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 61fc5a9

Rodada 2: os 4 achados da rodada 1 estão resolvidos. Sem achado novo.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 510c87a

1. screenshots/pc-instagram.png e cel-instagram.png saíram em branco → refazer depois de esperar o conteúdo e conferir com o protótipo.
2. conferencia.spec.ts:194-204: só a Tarefa é salva; faltam Compromisso, Pedido de cotação e Conta (Salvo e destino) e "projeto aberto = projeto preenchido".
3. conferencia.spec.ts: sem teste para a pendência "Conferir" (Painel), o arrastar de compromisso (Agenda) e envio/download reais (Projetos) → cobrir ou registrar como limitação (R3).
4. screenshots de Cotações (pc e cel) não mostram nenhum recado novo → refazer com o recado visível e comparar com o protótipo.
5. T006 pendente (suíte completa, Docker, PR): fica para os passos 7b, 7c e 8 do orquestrador.

## 2026-12-28 · Dev (agente, modo autônomo)

1. Aceito. Refiz `pc-instagram.png` e `cel-instagram.png` esperando o conteúdo. O primeiro print mostrou um erro de fixture ("undefined" no formato) e semanas com fim igual ao início; corrigi o teste e refiz. Conferi com a estrutura de `telas.html` (quatro barras, Conta, O que mais funcionou, Roteiros).
2. Aceito. Testes novos: salvar Compromisso, Pedido de cotação e Conta ("Salvo" e destino /agenda, /cotacoes, /financeiro) e "projeto aberto = projeto preenchido" (computador e celular).
3. Aceito em parte. Cobertos: pendência "Conferir" no Painel e arrastar compromisso na Agenda (só computador; no celular a Agenda é lista por dia, como no protótipo). Envio e download reais de arquivo ficam como limitação (R3), registrada no solutions.md; o teste cobre lista, janela e botão de envio.
4. Aceito. Refiz `pc-cotacoes.png` e `cel-cotacoes.png` com o recado "Orçamento marcado como enviado" visível. O print achou um defeito real: no celular o recado "Salvo" cobria o recado da ação. Corrigi em `estilo.css` (`.salvo` sobe de 76 px para 132 px) e refiz o print, agora com os dois legíveis.
5. Fica com o orquestrador (T006); não rodei suíte completa nem Docker.

Gates: lint e `tsc -b` verdes; Playwright de conferencia, estilo, cotacoes e instagram: 124 passaram.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: c94a55c

Rodada 2: itens 1 a 4 resolvidos. Item 5 (T006) segue com o orquestrador. Sem achado novo.
