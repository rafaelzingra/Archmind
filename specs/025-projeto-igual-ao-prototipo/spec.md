# Spec: 025 - Projeto igual ao protótipo

**Branch:** `spec/025-projeto-igual-ao-prototipo` · **Data:** 2026-12-28 · **Origem:** Feature 025 da visão do produto

## Contexto e limites

A lista de projetos mostra linhas sem planta nem tipo, e o projeto aberto só tem Resumo, Arquivos e Agentes. O objetivo é a lista e o projeto como no protótipo aprovado: planta, tipo, local, próximo marco, faixa das etapas e abas com tarefas, compromissos e parcelas.

**Fora de escopo:** desenhar planta; aba "Agentes" nova (ela já existe da 011 e só ganha a nova posição); tornar prazo e área opcionais (028).

**Decisões:** as do roadmap (tipo, local e rótulo do marco; a data do marco é o prazo; planta escolhida entre os arquivos, com o desenho simples quando não há; "Novo projeto" continua na lista; os três campos são editáveis) e as do [Grill](grill.md).

## Histórias

### US1 - Lista com cartões (P1)

Como arquiteta, quero ver a planta e o tipo de cada projeto na lista, para reconhecê-lo de relance.

1. **Dado** projetos, **quando** abre `/projetos`, **então** cada cartão mostra planta, nome, tipo, área, etapa e próximo marco ("Entrega 29 jan"), e clicar leva ao projeto. A ordem continua por prazo.
2. **Dado** projeto sem planta, **então** o cartão mostra o desenho simples do protótipo; sem tipo, a linha do tipo some; o cartão nunca fica quebrado.
3. **Dado** "Novo projeto", **então** o formulário ganha tipo, local e rótulo do marco (opcionais), além dos campos de hoje.

### US2 - Cabeçalho do projeto e etapas (P1)

Como arquiteta, quero o projeto abrir com sua planta e dados, para ter o contexto antes de agir.

1. **Dado** o projeto aberto, **então** o topo mostra a planta ao lado de nome, tipo, cliente, área, local e próximo marco (rótulo e data do prazo, em destaque quando vencido).
2. **Dado** a etapa atual, **então** a faixa mostra as cinco etapas: as anteriores "Concluída", a atual "Em andamento" e as seguintes "A fazer". "Avançar para ..." continua.
3. **Dado** "Editar dados", **quando** altera tipo, local ou rótulo do marco e salva, **então** o cabeçalho e a lista mostram o novo valor; campo vazio limpa tipo e local, e rótulo vazio volta a "Entrega".

### US3 - Planta do projeto (P1)

Como arquiteta, quero escolher a planta entre os arquivos do projeto, para a lista mostrar a imagem certa.

1. **Dado** arquivo PNG ou JPG do projeto, **quando** usa "Usar como planta" na aba Arquivos, **então** ele vira a planta do cabeçalho e do cartão.
2. **Dado** planta definida, **quando** usa "Remover planta", **então** volta o desenho simples; o arquivo continua nos arquivos.
3. **Dado** que a planta aponta para um arquivo, **então** ela mostra sempre a versão atual dele.
4. **Dado** PDF ou outro formato, **então** não há "Usar como planta".

### US4 - Abas Visão geral, Arquivos, Agentes e Financeiro (P1)

Como arquiteta, quero ver tarefas, compromissos e parcelas dentro do projeto.

1. **Dado** a "Visão geral", **então** lista as tarefas do projeto (marcar a caixa conclui ali mesmo e risca o título; desmarcar reabre) e os próximos compromissos (de hoje até hoje+41, 42 dias contando hoje, no máximo 5), com dia, hora e local.
2. **Dado** projeto sem tarefas, **quando** clica em "Nova tarefa", **então** abre o "Novo" já em Tarefa e com o projeto escolhido.
3. **Dado** a aba "Financeiro" (só titular), **então** mostra as parcelas e contas do projeto com vencimento no mês atual, com descrição, vencimento, situação e valor; sem nenhuma, "Nenhuma parcela em [mês]".
4. **Dado** a equipe, **então** não vê a aba "Financeiro" e a tela não chama `/api/contas`; com `?aba=financeiro` na URL, abre a Visão geral.
5. **Dado** "Abrir" em um arquivo, **então** a janela mostra nome, versão, prévia quando o formato permite (PDF, PNG, JPG) e "Baixar"; nos demais formatos, o aviso de que abre no programa de desenho e "Baixar". "Usar como planta" e as versões anteriores ficam nessa janela.
6. **Dado** `?aba=resumo`, link antigo, **então** abre a Visão geral.

### Casos de borda

- Planta cujo arquivo foi apagado ou sem link: cai no desenho simples, sem erro na tela.
- Falha ao carregar tarefas, compromissos ou parcelas: a seção mostra "Não foi possível carregar" com "Tentar de novo"; o resto do projeto continua.
- Tipo e local acima de 60 e 120 caracteres, e rótulo acima de 40: erro no campo.
- Projeto de outro escritório ou arquivo de outro projeto como planta: recusado (404).

## Regras

- **R1:** tipo (até 60), local (até 120) e rótulo do marco (até 40, padrão "Entrega") são texto livre, exibido sempre como texto. O tipo sugere Residência, Comercial, Interiores e Reforma, sem obrigar.
- **R2:** a data do marco é o prazo do projeto; não há data separada.
- **R3:** a planta é um arquivo PNG ou JPG do mesmo projeto; a imagem vem pelo link temporário dos arquivos (004), nunca por endereço público.
- **R4:** projetos existentes seguem válidos: tipo e local vazios, rótulo "Entrega", sem planta.
- **R5:** tarefas, compromissos e parcelas do projeto são os das telas de origem, filtrados pelo projeto; a aba não cria regra nova.

## Interface

- **Referência:** protótipo, `projetos.png`, `projeto-resumo.png`, `projeto-arquivos.png`, `celular-projetos.png`, `celular-projeto.png` (em `docs/prototipo/`).
- **Ações principais:** abrir projeto, Editar dados, Usar como planta, Remover planta, Avançar etapa, Nova tarefa, concluir tarefa, Abrir e Baixar arquivo.
- **Vazio, carregando e erro:** "Carregando...", "Nenhuma tarefa neste projeto", "Nenhum compromisso próximo", "Nenhuma parcela em [mês]", e os erros dos casos de borda.
- **No celular:** cartões em uma coluna; no projeto a planta fica acima dos dados, a faixa de etapas rola na horizontal e as abas cabem em linha rolável.

## Como saber que ficou certo

- **C1:** a lista mostra os campos da US1.1 por cartão; sem planta mostra o desenho simples; sem tipo, não quebra.
- **C2:** o formulário "Novo projeto" grava tipo, local e rótulo e eles voltam na lista e no projeto.
- **C3:** o cabeçalho mostra os dados da US2.1 e a faixa marca Concluída, Em andamento e A fazer conforme a etapa (as cinco etapas testadas).
- **C4:** "Editar dados" altera e limpa tipo, local e rótulo; validações de tamanho aparecem no campo.
- **C5:** "Usar como planta" só aparece para PNG e JPG; a planta aparece no cabeçalho e no cartão; "Remover planta" volta ao desenho; arquivo de outro projeto ou de formato inválido dá erro na API.
- **C6:** a Visão geral lista as tarefas do projeto (concluída fica riscada) e, de hoje até hoje+41 (42 dias contando hoje), até 5 compromissos daquele projeto; marcar conclui; sem tarefas, "Nova tarefa" abre o Novo com projeto.
- **C7:** a aba Financeiro lista só as contas do projeto no mês atual, e a equipe não vê a aba nem chama `/api/contas`, nem abrindo `?aba=financeiro` pela URL (cai na Visão geral).
- **C8:** "Abrir" mostra nome, versão, prévia (PDF e imagem) e "Baixar"; formato sem prévia mostra o aviso e "Baixar".
- **C9:** falha em tarefas, compromissos ou parcelas mostra a mensagem na seção e "Tentar de novo", sem derrubar a tela.
- **C10:** outro escritório não vê nem altera planta ou dados do projeto; os testes de 003 e 004 continuam passando.
- **C11:** no celular, lista e projeto cabem na tela sem rolagem lateral da página.
