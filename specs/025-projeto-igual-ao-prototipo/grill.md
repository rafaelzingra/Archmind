# Grill: 025 - Projeto igual ao protótipo

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 003 (projetos), 004 (arquivos e links temporários) e 024 (menu e "Novo"), todas entregues. Reaproveita 005, 006 e 008 (agenda, tarefas, contas) e a aba "Agentes" da 011.
- **Insumos externos:** nenhum. Os testes criam as imagens de planta.

## Perguntas

### Q1 - Como o tipo do projeto é escolhido?

- **A (recomendada):** texto livre opcional (até 60), com sugestões Residência, Comercial, Interiores e Reforma.
- **B:** lista fechada.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (a 026 e a 028 ainda mexem em tipos; lista fechada trava e quebra projetos existentes).

### Q2 - Como a planta é escolhida e guardada?

- **A (recomendada):** o projeto guarda a referência ao arquivo (não a uma versão); "Usar como planta" na aba Arquivos, só PNG e JPG; sempre a versão atual.
- **B:** upload separado só para a planta.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (duplica armazenamento; o roadmap diz "entre os arquivos do projeto").

### Q3 - As abas incluem "Agentes", que já existe?

- **A (recomendada):** sim: Visão geral, Arquivos, Agentes e Financeiro, como em `projeto-resumo.png`. Sem mexer no conteúdo de Agentes.
- **B:** esconder Agentes.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (tiraria a 011 de uso).

### Q4 - Quais tarefas, compromissos e parcelas aparecem?

- **A (recomendada):** tarefas abertas (sem limite) e até 5 compromissos de hoje em diante (janela de 42 dias); parcelas e contas do mês atual. Filtro no navegador, sobre as APIs existentes, sem endpoint novo.
- **B:** criar filtros por projeto no servidor.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (escopo e superfície maiores para uma escala de escritório pequeno).

### Q5 - O que o "Próximo marco" mostra?

- **A (recomendada):** rótulo editável (padrão "Entrega") mais o prazo. Sem data própria.
- **B:** marco com data própria.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (contraria a decisão do roadmap de acompanhar o prazo).

### Q6 - A faixa de etapas, na última etapa (Obra)?

- **A (recomendada):** Obra fica "Em andamento" (não há etapa depois dela) e as anteriores "Concluída".
- **B:** Obra "Concluída".
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (o sistema não tem conceito de projeto encerrado).

## Riscos

- **K1:** a lista faz um pedido de link por planta. É uso local e poucos projetos; se pesar, a lista pede só os visíveis.
- **K2:** testes de `projetos.spec.ts` e do resumo antigo (aba "Resumo", textos de `dl`) mudam junto com a tela, sem enfraquecer o que verificam.
- **K3:** migration com o próximo número livre depois de trazer a `develop` (ver "Armadilhas" em `docs/arquitetura.md`).
- **K4:** `Projeto.tsx` cresce; separar a visão geral e a aba Financeiro em arquivos próprios, com nomes que não difiram só por maiúscula.
