# Spec: 020 - Corrigir cadastros

**Branch:** `spec/020-corrigir-cadastros` · **Data:** 2026-12-30 · **Origem:** Feature 020 da visão do produto

## Contexto e limites

Hoje o cliente não se edita, o projeto não sai da lista e uma etapa avançada sem querer não volta. Esta feature cobre os três, sem apagar nada. A edição de projeto da 025 é reaproveitada: entram o nome do projeto, o cliente, o arquivo e a volta de etapa.

**Fora de escopo:** excluir projeto ou cliente de vez; juntar clientes repetidos; trocar o cliente de um projeto por outro.

**Decisões:** as do roadmap (bloco da Feature 020) e as do [Grill](grill.md).

## Histórias

### US1 - Corrigir os dados do cliente (P1)

Como arquiteta, quero editar nome, e-mail e telefone de um cliente, para corrigir o que digitei errado.

1. **Dado** um cliente, **quando** altero o nome e salvo, **então** o novo nome aparece em Projetos, no projeto, no Financeiro e no Estúdio.
2. **Dado** um nome vazio ou um e-mail inválido, **então** vejo o erro no campo e nada é salvo.
3. **Dado** o projeto aberto, **quando** toco em "Editar dados", **então** posso corrigir também o nome do projeto e os dados do cliente dele, na mesma janela.

### US2 - Arquivar e trazer de volta um projeto (P1)

1. **Dado** um projeto sem agente trabalhando, **quando** arquivo e confirmo, **então** ele some de Projetos, do painel, da agenda e das escolhas de projeto nos formulários.
2. **Dado** o projeto arquivado, **quando** abro "Arquivados" em Projetos, **então** o encontro, abro e vejo tudo dele, com a faixa "Arquivado em <dia>" e o botão "Trazer de volta".
3. **Dado** um agente trabalhando no projeto, **quando** tento arquivar, **então** a tela diz "Este projeto tem um agente trabalhando. Espere ele terminar ou recuse o trabalho" e nada muda.
4. **Dado** um projeto arquivado, **então** as contas dele continuam no Financeiro, com o nome do projeto.
5. **Dado** um projeto arquivado, **quando** o trago de volta, **então** ele reaparece como estava, na mesma etapa.

### US3 - Arquivar e trazer de volta um cliente (P1)

1. **Dado** um cliente sem projeto ativo, **quando** arquivo e confirmo, **então** ele sai da lista de clientes e da escolha ao criar projeto.
2. **Dado** um cliente com projeto ativo, **quando** tento arquivar, **então** a tela diz "Este cliente ainda tem o projeto <nome>" (todos os nomes, se forem vários) e nada muda.
3. **Dado** "Arquivados" na lista de clientes, **quando** trago um de volta, **então** ele volta à lista e às escolhas.
4. **Dado** um projeto arquivado de um cliente arquivado, **quando** trago o projeto de volta, **então** o cliente volta junto, e a confirmação avisa isso antes.

### US4 - Voltar o projeto para a etapa anterior (P1)

1. **Dado** um projeto fora do Briefing, **quando** toco em "Voltar para <etapa anterior>" e confirmo, **então** ele passa a ela.
2. **Dado** a confirmação, **então** o texto diz de qual etapa para qual, e que arquivos, trabalhos dos agentes, tarefas e contas ficam como estão.
3. **Dado** outra aba que já mudou a etapa, **quando** confirmo, **então** a tela recarrega e avisa "A etapa mudou" sem voltar nada.

### Casos de borda

- Projeto arquivado é só leitura: não edita, não avança, não volta, não recebe pedido a agente, arquivo, tarefa, compromisso nem conta nova. O servidor recusa mesmo que a tela seja burlada.
- Cliente arquivado é só leitura: não edita; trazê-lo de volta antes é o caminho.
- Arquivar ou trazer de volta o que já está nesse estado não dá erro e devolve o item como está.
- Trabalho de agente já pronto, esperando aprovação, não impede arquivar; o agente em andamento ou refazendo, sim. Enquanto o projeto está arquivado, esse trabalho não pode ser devolvido, refeito nem decidido e some das pendências do Estúdio e do Painel; volta a aparecer com o projeto.
- Projeto novo não nasce de cliente arquivado, e item existente não se move para projeto arquivado (o que já está nele continua editável).
- Tarefas e compromissos já criados em projeto arquivado continuam onde estão e mostram o nome do projeto; o prazo do projeto sai da agenda e do painel.
- Voltar etapa não desfaz aprovação, entrega nem trabalho de agente. O Estúdio passa a sugerir de novo os agentes da etapa a que voltou só se eles ainda não trabalharam nela, como hoje.

## Regras

- **R1:** arquivar nunca apaga: o item e tudo que aponta para ele ficam no banco e voltam intactos.
- **R2:** projeto arquivado não aparece em listas, painel, agenda nem escolhas de formulário, mas abre por link direto e pela lista de arquivados.
- **R3:** contas do projeto arquivado seguem no Financeiro e continuam editáveis e recebíveis (o dinheiro continua a receber); só não se cria conta nova para ele.
- **R4:** projeto com agente trabalhando (estado Andando ou Devolvido) não se arquiva.
- **R5:** cliente com projeto ativo não se arquiva, e a recusa diz quais.
- **R6:** a volta de etapa é de uma em uma, nunca do Briefing, e só com confirmação na tela.
- **R7:** valem as mesmas validações da criação (nome do projeto até 120, nome do cliente até 120, e-mail válido, telefone até 30).
- **R8:** quem pode fazer estas ações é quem já edita projeto hoje (025); nenhuma regra de papel nova.

## Interface

- **Referência:** sem protótipo próprio. Ações discretas (`botao-texto`), sem mudar o desenho das telas do protótipo.
- **Ações principais:**
  - Projeto: ao lado de "Editar dados", "Voltar para <etapa>" e "Arquivar". Cada uma abre uma janela de confirmação curta (`Janela`). Projeto arquivado mostra a faixa e só "Trazer de volta".
  - Projetos: link discreto "Arquivados" e outro "Clientes". "Arquivados" mostra a lista de arquivados no mesmo desenho, com "Voltar à lista".
  - Clientes (`/clientes`, sem item no menu): lista com nome, contato e projetos ativos; por cliente "Editar" e "Arquivar"; link "Arquivados" com "Trazer de volta".
- **Vazio, carregando e erro:** "Nenhum projeto arquivado." e "Nenhum cliente arquivado."; recusas (agente, projeto ativo) em texto no alerta da janela; falha geral com a mensagem de sempre.
- **No celular:** as ações quebram de linha sem rolagem horizontal; janelas ocupam a largura; alvos de toque com o tamanho já usado.

## Como saber que ficou certo

- **C1:** editar o cliente muda o nome em Projetos, no projeto, no Financeiro e no Estúdio sem recarregar o cadastro (US1).
- **C2:** projeto arquivado some das listas, do painel, da agenda e das escolhas, abre pela lista de arquivados e volta igual; as contas dele seguem no Financeiro (US2).
- **C3:** arquivar com agente trabalhando, ou cliente com projeto ativo, é recusado com o motivo e o nome, na tela e no servidor (US2, US3).
- **C4:** voltar etapa pede confirmação, anda uma etapa, não apaga nada e trata a etapa desatualizada (US4).
- **C5:** projeto e cliente arquivados recusam qualquer alteração no servidor, e nenhum dado de outro escritório é alcançável por estas ações.
- **C6:** as telas funcionam no celular (390 px) sem rolagem horizontal, com prints do computador e do celular.
