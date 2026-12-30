# Grill: 042 - Caderno executivo em PDF

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 039 (PDF da entrega em Arquivos, `EntregaEmArquivo`), 040 (3D, `cena.js`, fotos) e 041 (escolha da proposta, versões das fotos) constam como concluídas em `docs/visao-do-produto.md`; o código está na `develop`. Nada pendente.
- **Insumos externos:** nenhum para construir e testar no sistema. O teste real (`node estudio/testar.mjs`) depende de Claude Code, Edge ou Chrome e internet neste computador, que são de quem opera. As lojas da lista liberada podem mudar de endereço ou bloquear leitura automática: nesse caso o produto fica "a definir", como a spec manda, e a lista é aumentada em `estudio/.claude/trabalho.json`. Não bloqueia a feature.

## Perguntas

### Q1 - Que agente escreve o caderno?

- **A (recomendada):** o `projeto-executivo` que já existe, com o caderno como segunda entrega junto do `resultado.json`.
- **B:** um agente novo "Caderno", depois do executivo.
- **Resposta:** Decidido no modo autônomo (2026-12-29), revisar: opção A. Alternativas: B (mais uma etapa na sequência da 037, mais uma aprovação e o agente novo não teria o raciocínio das medidas que o executivo acabou de fazer).

### Q2 - Em que formato o agente escreve as pranchas?

- **A (recomendada):** um `caderno.html` só com as pranchas (`<section class="prancha" data-tipo="...">`), tabelas HTML e desenhos em SVG. O modelo do estúdio põe margem, rodapé, tipografia e estilos de cota e tabela.
- **B:** um JSON com cada prancha descrita por campos, e o programa desenha.
- **Resposta:** Decidido no modo autônomo (2026-12-29), revisar: opção A. Alternativas: B (o agente fica preso aos desenhos que o programa sabe fazer, e planta, vista e plano de corte são desenhos livres).

### Q3 - Quais pranchas são obrigatórias?

- **A (recomendada):** Capa, Compras e Montagem sempre; as outras sete só quando o projeto pede, e o agente diz no `resumo` as que deixou de fora e por quê.
- **B:** todas as dez sempre.
- **C:** nenhuma obrigatória.
- **Resposta:** Decidido no modo autônomo (2026-12-29), revisar: opção A. Alternativas: B (marcenaria vazia num projeto sem marcenaria é página inventada), C (caderno sem lista de compras ou sem ordem de montagem não cumpre o objetivo).

### Q4 - Sem Edge nem Chrome, o caderno sai assim mesmo?

- **A (recomendada):** não. O trabalho falha com a frase "Não achei o Edge nem o Chrome para gerar o caderno", e a arquiteta tenta de novo depois de instalar.
- **B:** entrega só o `resultado.json`, sem caderno.
- **Resposta:** Decidido no modo autônomo (2026-12-29), revisar: opção A. Alternativas: B (o executivo pareceria concluído sem a parte principal; o Windows traz o Edge, então o caso é raro).

### Q5 - Como o programa confere as contas?

- **A (recomendada):** células de valor levam `data-valor`, e a linha de total `data-soma="<grupo>"`, com `data-limite` opcional (por exemplo, área das peças não passa da área das chapas). O modelo confere na página e o `ligar.mjs` recusa a diferença. Conta fora desse formato (texto livre) não é conferida, e a instrução manda o agente usar o formato em total de compras, plano de corte e áreas.
- **B:** conferir lendo o texto das tabelas.
- **Resposta:** Decidido no modo autônomo (2026-12-29), revisar: opção A. Alternativas: B (formato de moeda, vírgula e "a definir" tornam a leitura de texto frágil).

### Q6 - Como garantir "link que abre" sem rede no programa?

- **A (recomendada):** o agente abre o link com a leitura de páginas liberada só para a lista de lojas; o `ligar.mjs` confere que todo link do caderno é `https` e de um domínio da mesma lista (lida de `estudio/.claude/trabalho.json`), sem abrir nada. Link fora da lista é recusado.
- **B:** o `ligar.mjs` abre cada link e confere a resposta.
- **Resposta:** Decidido no modo autônomo (2026-12-29), revisar: opção A. Alternativas: B (loja bloqueia robô e o link que abre no navegador dela falharia no teste; também colocaria o `ligar.mjs` em rede aberta).

### Q7 - De onde vem a "uma cor do projeto" do rodapé?

- **A (recomendada):** cor fixa do estúdio no CSS do modelo. O projeto não tem cor no sistema, e assim não há coluna, migration nem dado novo.
- **B:** cor derivada do id do projeto.
- **C:** a arquiteta ou o agente escolhe a cor (hexadecimal validado na capa).
- **Resposta:** Decidido no modo autônomo (2026-12-29), revisar: opção A. Alternativas: B (cor diferente a cada projeto sem ela ter escolhido, e pode sair feia), C (pergunta a mais e mais um campo para validar; pode entrar depois, sem mudar o resto).

## Riscos

- **K1:** o agente errar medida ou preço mesmo com a regra. Mitigação: caderno é rascunho até ela aprovar; "a definir" no lugar de palpite; asterisco nas medidas a confirmar; teste real olhando prancha por prancha.
- **K2:** HTML do agente tentar rodar código ou carregar algo de fora. Mitigação: `script`, `iframe`, `on...=`, `<link>` e `url()` externo são recusados, e a página tem CSP sem script do agente e navegador sem rede (Solutions).
- **K3:** o desenho sair fora de escala por defeito do agente. Mitigação: a escala vem de `data-escala` e quem dimensiona o SVG na página é o modelo, não o agente.
- **K4:** PDF grande demais. Mitigação: teto de 30 MB no envio, fotos já reduzidas pela 041.
