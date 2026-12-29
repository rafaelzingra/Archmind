# Grill: 033 - Conferência final com o protótipo

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 024 a 032 constam como concluídas em `docs/visao-do-produto.md` (PRs #34 a #57). Nada pendente.
- **Insumos externos:** nenhum. O protótipo já está no repositório (`docs/prototipo/`); os dados de exemplo saem de `comportamento.js`.

## Perguntas

### Q1 - O que conta como "telas do Estúdio", fora de escopo?

- **A (recomendada):** Estúdio, Revisão, Marcenaria, a janela "Pedir ao agente" e a aba "Agentes" do projeto.
- **B:** só a tela Estúdio; aba Agentes e janela de pedido entram.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (a aba e a janela existem só para os agentes e já têm feature própria, 011 a 016).

### Q2 - Como registrar o que foi conferido?

- **A (recomendada):** a lista fica no Solutions; o resultado (igual, corrigida, diferença) vai no PR, e um teste automatizado guarda o percurso.
- **B:** um arquivo de relatório em `docs/`.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (documento a mais para manter, sem pedido do roadmap).

### Q3 - Diferença que exigiria função ou regra nova?

- **A (recomendada):** não se faz; entra na lista do PR com o motivo.
- **B:** corrige mesmo assim, dentro da 033.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (a "Fora de escopo" proíbe função fora do protótipo e a 033 ficaria sem limite).

### Q4 - O teste de conferência cobre quais larguras?

- **A (recomendada):** computador (1280 px) e celular (390 px), as duas que o projeto já usa nos testes.
- **B:** também tablet.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (o protótipo só define dois layouts, ponto de quebra 820 px).

## Riscos

- **K1:** a lista é grande; para caber no teto, as linhas são agrupadas por tela e o teste reaproveita os testes das features 024 a 032 em vez de repeti-los.
- **K2:** corrigir texto pode quebrar teste de feature anterior; rodar a suíte inteira a cada correção.
- **K3:** o protótipo usa datas fixas (janeiro); o sistema usa a data de hoje. Compara-se o formato, não o dia.
