# Grill: 041 - Ambiente atual e propostas

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 037 (sequência dos agentes, `instrucoes` e `proximo`), 039 (PDF da entrega aprovada) e 040 (3D navegável, `cena.js`, `versoes` do palco) constam como concluídas em `docs/visao-do-produto.md`. Nada pendente.
- **Insumos externos:** nenhum para construir e testar no sistema. A conferência com o Claude real (`node estudio/testar.mjs`) usa dados inventados e depende do Claude Code e do Edge ou Chrome já instalados neste computador, que é de quem opera.

## Perguntas

### Q1 - Como o sistema sabe que ela tocou em "fazer as propostas", e não em um comentário comum?

- **A (recomendada):** coluna própria (`fase_pedida`) gravada pelo `devolver` com `propostas: true`. O agente recebe uma linha explícita no `pedido.md`, e o `ligar.mjs` confere que a fase entregue bate.
- **B:** o botão manda um comentário fixo e o agente interpreta o texto.
- **Resposta:** Decidido no modo autônomo (2026-12-29), revisar: opção A. Alternativas: B (o agente poderia confundir "está certo, só ajuste a cor" com o avanço de fase, e o `ligar.mjs` não teria como conferir).

### Q2 - Onde fica a escolha da proposta?

- **A (recomendada):** coluna `escolha` no trabalho, com o id da versão. Vai no pedido do próximo agente, na entrega que ele lê e no PDF.
- **B:** dentro de `decisoes`, junto das decisões da revisão.
- **Resposta:** Decidido no modo autônomo (2026-12-29), revisar: opção A. Alternativas: B (`decisoes` é por achado e é zerada a cada devolução; misturar os dois significados confunde).

### Q3 - Como ligar a proposta ao 3D?

- **A (recomendada):** cada proposta tem um `id` igual ao de uma versão de `export const versoes` no `cena.js`. O palco já cria um botão por versão e já fotografa cada uma. A foto passa a levar o `versao` dela, para o PDF filtrar.
- **B:** um `cena.js` por proposta.
- **Resposta:** Decidido no modo autônomo (2026-12-29), revisar: opção A. Alternativas: B (o limite de tamanho do 3D se multiplica e o ambiente atual se repete três vezes).

### Q4 - Dá para aprovar o "Ambiente atual"?

- **A (recomendada):** não. O servidor recusa; a saída é "fazer as propostas" ou devolver. A fase só termina com a escolha.
- **B:** sim, para quem só quer o 3D do que existe.
- **Resposta:** Decidido no modo autônomo (2026-12-29), revisar: opção A. Alternativas: B (quem só quer o 3D do atual pede ao agente um ajuste pontual, que não tem fase; aprovar a fase `atual` abriria um estado sem escolha que o executivo não entende).

### Q5 - Quantas fotos vão na entrega com várias versões?

- **A (recomendada):** até 6 por versão (as 5 primeiras vistas e a noturna), 18 no total; se as fotos passarem de 5 MB em base64, o `ligar.mjs` reduz as vistas por versão (mantendo a primeira e a noturna) até caber. O teto de hoje é 16 no total e cortaria uma proposta inteira.
- **B:** manter 16 no total.
- **Resposta:** Decidido no modo autônomo (2026-12-29), revisar: opção A. Alternativas: B (as últimas versões ficariam sem foto no PDF e para o próximo agente). O limite de 8 MB do resultado devolve 422, por isso a redução automática antes de enviar.

## Riscos

- **K1:** o agente entregar propostas parecidas. Mitigação: instrução explícita no `design-3d.md` (R4) e conferência de foto na task de teste real, ajustando a instrução até saírem diferentes.
- **K2:** o 3D com três versões passar do limite de 400 mil caracteres ou demorar a montar. Mitigação: `repetir()` e funções já recomendadas no `cena.md`; o `ligar.mjs` já devolve esse erro ao agente.
- **K3:** o `ligar.mjs` conferir ids de versão exige que o palco devolva a lista de versões. Mitigação: o palco passa a informar `versoes` na mensagem `montada`, e a ausência da lista conta como erro de cena.
