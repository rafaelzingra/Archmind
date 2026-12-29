# Spec: 033 - Conferência final com o protótipo

**Branch:** `spec/033-conferencia-final-com-o-prototipo` · **Data:** 2026-12-28 · **Origem:** Feature 033 da visão do produto

## Contexto e limites

Cada tela foi feita em uma feature separada (024 a 032) e pequenas diferenças passam. O objetivo é percorrer o protótipo inteiro, ação por ação, e deixar o sistema igual a ele, no computador e no celular, ou explicar cada diferença que fique.

**Fora de escopo:** função que não está no protótipo; telas do Estúdio (Estúdio, Revisão, Marcenaria, pedido ao agente e a aba "Agentes" do projeto); redesenho. Dados de exemplo do protótipo não entram no sistema, só nos testes.

**Decisões:** as do roadmap (a lista sai de `docs/prototipo/fonte/comportamento.js`, ação por ação) e as do [Grill](grill.md).

## Histórias

### US1 - Lista de conferência (P1)

Como dona do produto, quero uma lista das telas, janelas e ações do protótipo, para saber o que foi conferido.

1. **Dado** o protótipo, **então** cada tela, janela e ação de `comportamento.js` e `telas.html` fora do Estúdio vira uma linha da lista (tela, ação, resultado esperado, texto exato do protótipo); todo `dlg` e todo `diga(...)` de `comportamento.js` aparece, no [Solutions](solutions.md).
2. **Dado** uma ação do protótipo sem linha na lista, **então** a feature não está pronta (C1).

### US2 - Percorrer no computador (P1)

1. **Dado** o sistema com dados equivalentes aos do exemplo (R1), **quando** cada linha da lista é executada, **então** o resultado bate com o protótipo: textos, ordem, rótulos, cores de estado, mensagens ("Salvo", "Prazo definido...", etc.), foco e fechamento das janelas com Esc.
2. **Dado** uma diferença, **então** ela é corrigida (R2) ou fica listada no PR com o motivo (R3).

### US3 - Percorrer no celular (P1)

1. **Dado** a largura de celular, **então** as mesmas linhas são executadas: barra inferior com "Mais", janelas, listas em coluna única, sem rolagem lateral, alvos de toque confortáveis.

### US4 - Teste que guarda o resultado (P2)

1. **Dado** a lista conferida, **então** um teste automatizado percorre as linhas (computador e celular) com as fixtures de exemplo só no teste, para que uma feature futura não reabra a diferença.

### Casos de borda

- Ação do protótipo que depende de coisa fora de escopo (agente, arquivo real, emissão de nota por serviço): a linha vale pela versão do sistema já decidida nas features 028 a 032 e entra no PR como diferença consciente com o motivo.
- Texto do protótipo que é exemplo de dado (nomes, valores, "há 12 minutos"): não é comparado; compara-se o texto de interface.

## Regras

- **R1:** dados de exemplo (Casa Jatobá, Renata Prado, etc.) existem só em testes; nenhum dado de exemplo é criado pelo sistema.
- **R2:** correção só altera interface e textos para igualar o protótipo; não cria função nova nem muda regra de negócio de feature concluída. Se igualar exigir regra nova, vira diferença listada.
- **R3:** diferença não corrigida entra na lista do PR com: tela, o que o protótipo faz, o que o sistema faz, motivo.

## Interface

- **Referência:** protótipo, todas as telas menos "Estúdio" (`docs/prototipo/*.png` e `fonte/`).
- **Ações principais:** as da lista.
- **Vazio, carregando e erro:** conferidos onde o protótipo mostra (ex.: "Nenhuma publicação ainda", dia sem compromisso); onde o protótipo não mostra, vale o que as features 024 a 032 definiram.
- **No celular:** US3.

## Como saber que ficou certo

- **C1:** a lista cobre toda janela e toda mensagem `diga(...)` do protótipo fora do Estúdio; nenhuma sem linha.
- **C2:** toda linha está marcada como igual, corrigida ou diferença listada no PR com o motivo.
- **C3:** a lista foi executada no computador e no celular com prints comparados ao protótipo (celular só da janela visível).
- **C4:** o teste de conferência passa e usa dados de exemplo só dentro do teste.
- **C5:** `npx tsc -b`, `npm run test` e `./mvnw verify` continuam verdes.
