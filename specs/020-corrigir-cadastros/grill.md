# Grill: 020 - Corrigir cadastros

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 003 (clientes e projetos), 025 (edição de projeto) e 042 (caderno; mudou o Estúdio e os Arquivos) constam como concluídas em `docs/visao-concluidas.md` e o código está na `develop`. Nada pendente.
- **Insumos externos:** nenhum. Tudo se testa com dados criados nos testes.

## Perguntas

### Q1 - Quando "um agente está trabalhando"?

- **A (recomendada):** trabalho do projeto em `ANDANDO` ou `DEVOLVIDO` (o agente ainda vai ou está refazendo). `PRONTO` espera a arquiteta e `APROVADO`/`FALHOU` acabaram, então não impedem.
- **B:** qualquer trabalho que não seja `APROVADO` ou `FALHOU`, incluindo `PRONTO`.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (travaria o arquivamento por um trabalho que só espera a decisão dela, que pode ser justamente recusar).

### Q2 - O que acontece com o cliente arquivado quando o projeto arquivado dele volta?

- **A (recomendada):** o cliente volta junto, e a janela avisa antes.
- **B:** recusar com "traga o cliente de volta primeiro".
- **C:** o projeto volta e o cliente continua arquivado.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (dois passos para uma intenção só), C (projeto ativo de cliente arquivado quebra a regra de que cliente arquivado não tem projeto ativo).

### Q3 - Dá para trocar o cliente de um projeto?

- **A (recomendada):** não nesta feature. Digitou errado, corrige o cliente. O cliente cadastrado em duplicado fica para a "juntar clientes", que o roadmap deixou de fora.
- **B:** sim, escolhendo outro cliente na edição.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (vira o caminho para juntar repetidos por baixo dos panos, sem tratar o cliente que sobra).

### Q4 - Onde ficam a lista de clientes e a de arquivados?

- **A (recomendada):** links discretos em Projetos: "Arquivados" (projetos) e "Clientes" (rota `/clientes`, sem item novo no menu). Os arquivados de cada um ficam dentro da própria tela, por um link.
- **B:** itens novos no menu.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (muda o desenho de navegação do protótipo, que o roadmap pede para não mexer).

### Q5 - Tarefas, compromissos e prazo de um projeto arquivado?

- **A (recomendada):** tarefas e compromissos já criados ficam; o prazo do projeto sai da agenda e do painel (é a lista de projetos dele). Não se cria item novo ligado ao arquivado.
- **B:** esconder também as tarefas e compromissos dele.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (esconde trabalho que ainda existe na semana dela e pode mascarar uma pendência).

### Q6 - A confirmação é só na tela?

- **A (recomendada):** sim, janela de confirmação para arquivar e para voltar etapa; o servidor protege pelas regras (agente, projeto ativo, etapa esperada), não por um campo "confirmado".
- **B:** o servidor exige `confirmado: true`.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (campo que o cliente de API mandaria sempre, sem proteger nada).

### Q7 - O que fazer com os trabalhos do Estúdio de um projeto arquivado?

- **A (recomendada):** recusar `devolver`, `tentar`, `decisao` e `aprovar` com 409 `projeto_arquivado`; trabalho `PRONTO` não impede arquivar, mas some das pendências do Estúdio e do Painel até o projeto voltar.
- **B:** só arquivar quando não houver `PRONTO` pendente.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (obriga a aprovar ou recusar algo só para arquivar, e contraria a Q1).

### Q8 - Projeto novo com cliente arquivado?

- **A (recomendada):** recusar com 409 `cliente_arquivado`, mesmo por chamada direta.
- **B:** aceitar e desarquivar o cliente.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (traz de volta, sem ela pedir, um cliente que ela tirou da lista).

### Q9 - Mover item existente para projeto arquivado?

- **A (recomendada):** recusar só quando o projeto informado é arquivado e diferente do atual; o item que já está nele segue editável.
- **B:** recusar qualquer edição de item de projeto arquivado.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (impede receber ou ajustar uma conta, contra R3).

## Riscos

- **K1:** esquecer algum lugar que lista projeto ou cliente e mostrar arquivado. Mitigação: filtro único nas consultas de listagem e escolha, e teste que cria um arquivado e confere Projetos, painel, agenda, escolhas e Estúdio (Solutions).
- **K2:** corrida entre arquivar e um agente começar. Mitigação: trava de linha (`for update` ao arquivar, `for share` ao pôr agente para trabalhar) e teste de concorrência (Solutions).
