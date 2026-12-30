# Plan: 041 - Ambiente atual e propostas

- **Ordem:** (1) migration e servidor, porque tela e `ligar.mjs` dependem do contrato; (2) conferências em `trabalho.mjs`, palco e `ligar.mjs`; (3) tela; (4) PDF; (5) instruções dos agentes e teste com o Claude real por último, porque só dá para ajustar o texto do agente com tudo ligado.
- **Integração:** o `resultado.json` com `fase`/`propostas` é o elo entre agente, `ligar.mjs`, servidor, tela e PDF; o `id` da proposta é o `id` da versão do `cena.js`, e a `versao` da foto leva esse mesmo id ao PDF. Detalhes no [Solutions](solutions.md).
- **Riscos técnicos:** o agente entregar propostas parecidas (K1 do Grill: ajustar a instrução vendo as fotos); 3D com três versões pesado (K2); quebrar entrega antiga (os testes existentes rodam sem mudança); mudar o palco sem mudar o `cena.md` (mudar os dois juntos, como pede `docs/arquitetura.md`).
- **Validação:** testes de unidade, Java e Playwright passando; o percurso completo no computador com Docker: pedir Design 3D, conferir o atual, "fazer as propostas", comentar, escolher, aprovar, ver o pedido do executivo e o PDF em Arquivos; as três fases com o Claude real e os prints em `screenshots/`.
