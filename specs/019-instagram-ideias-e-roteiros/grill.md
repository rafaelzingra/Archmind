# Grill: 019 - Instagram: ideias e roteiros

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 011 (Estúdio, ponte, `ligar.mjs`), 032 (tabelas e tela de Instagram) e 042 (agentes e `trabalho.json` atuais) constam como concluídas em `docs/visao-do-produto.md`. O trabalho do Estúdio hoje exige projeto (`projeto_id` não nulo, junções internas com `projeto` em `EstudioController`, `PonteController` e `EntregaEmArquivo`): a feature muda isso (Q1).
- **Insumos externos:** nenhum para construir e testar. O teste real (`node estudio/testar.mjs`) depende de Claude Code e internet neste computador, que são de quem opera, e não bloqueia a feature. Não precisa de conta do Instagram nem da Meta.

## Perguntas

### Q1 - Como representar um trabalho que não é de um projeto?

- **A (recomendada):** `projeto_id` passa a aceitar nulo; nulo é "trabalho do escritório". Consultas viram `left join`.
- **B:** criar um projeto fictício "Escritório" por escritório.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (o projeto fictício apareceria em Projetos, no Painel, em contagens e na lista de clientes).

### Q2 - Como ela aprova?

- **A (recomendada):** marca as ideias que gostou e aprova só elas.
- **B:** aprova as três ou nenhuma.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (o roadmap diz "aprova as que gostar").

### Q3 - O que acontece com as ideias não escolhidas?

- **A (recomendada):** somem com o trabalho aprovado; para ter outras, ela pede de novo.
- **B:** ficam guardadas para escolher depois.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (nova tabela e nova tela para algo que o pedido novo resolve).

### Q4 - O que o agente sabe dos projetos?

- **A (recomendada):** uma lista anônima ("Projeto A, B..."): etapa, área e o resumo das entregas aprovadas dos agentes. Nome do projeto e do cliente não vão ao agente. Até 10 projetos, os mais recentes.
- **B:** só etapa e área.
- **C:** nome do projeto incluído.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (as ideias não teriam o tipo e a solução, que o roadmap pede), C (o nome costuma ser o do cliente).

### Q5 - Como garantir que dado de cliente não entra?

- **A (recomendada):** instrução do agente e conferência mecânica: o `ligar.mjs` recebe os nomes de projeto e de cliente (só ele, nunca o agente) e recusa o resultado que os contém, ou que tem "R$", e-mail ou telefone; o servidor repete a conferência ao receber o resultado.
- **B:** só a instrução.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (depende só da boa vontade do modelo). A conferência não pega endereço nem imagem: ficam para a instrução e o teste real.

### Q6 - O assunto

- **A (recomendada):** texto livre opcional, até 300 caracteres, no pedido.
- **B:** lista fixa de temas.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (limita o que ela pode pedir).

### Q7 - Onde ela acompanha o trabalho?

- **A (recomendada):** só na tela Instagram, com endpoints próprios do titular; no Estúdio o trabalho aparece na lista e abre com um aviso e o caminho para a tela Instagram, sem botões de aprovar.
- **B:** usar a tela Trabalho do Estúdio.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (a equipe, que não é titular, aprovaria pelo Estúdio, e a escolha por ideia não existe lá).

### Q8 - Quem lê o conteúdo do trabalho no Estúdio, que a equipe acessa?

- **A (recomendada):** só o titular; a equipe vê estado e passo, com título genérico.
- **B:** todos, como nos outros agentes.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (a equipe leria assunto e ideias de uma tela que é só do titular). O pedido único por escritório também é garantido por índice único parcial, não só por consulta.

## Riscos

- **K1:** número ou projeto inventado nas ideias. Mitigação: regra 2 do `estudio/CLAUDE.md`, instrução específica e teste real com e sem números.
- **K2:** quebrar o Estúdio ao aceitar trabalho sem projeto (junções internas, `sugestoes` com agente sem etapa). Mitigação: lista dos pontos no Plan e testes de regressão dos trabalhos existentes.
- **K3:** nome de cliente passar em forma que a conferência não pega (apelido). Mitigação: a revisão dela antes de aprovar e o teste real.
