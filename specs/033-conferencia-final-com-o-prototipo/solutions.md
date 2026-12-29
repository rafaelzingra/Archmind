# Solutions: 033 - Conferência final com o protótipo

Sem API nem tabela nova. Só interface, textos e um teste. Regras e critérios na [spec](spec.md).

## Como a conferência é feita

1. Para cada tela, abre-se `telas.html` e `comportamento.js` e compara-se com o sistema em `docker compose up --build`, com dados semeados pelo teste (R1).
2. Cada linha da lista abaixo recebe: igual, corrigida (commit) ou diferença (PR).
3. As correções ficam em `frontend/src/` (componentes e estilos das telas). Backend só pode mudar texto de mensagem exibido na tela, sem mudar contrato nem regra (R2); os testes de backend (`./mvnw verify`) seguem verdes.
4. **Critério objetivo de cobertura:** toda janela `dlg` e toda chamada `diga(...)` de `comportamento.js` tem linha própria. A tabela agrupa por tela, mas a coluna lista cada janela e cada mensagem; o teste tem um caso por item.

## Lista de conferência

Cada linha vale para computador e celular. Texto exato: o de `comportamento.js`.

| Tela | Ações e janelas a percorrer |
|---|---|
| Navegação | janela "Avisos" (drawer, lista de pendências e "Nada esperando decisão. Bom momento para olhar os projetos." (o protótipo não tem "Nenhum aviso novo")); itens do menu na ordem Painel, Agenda, Tarefas, Cotações, Projetos, Estúdio, Financeiro, Instagram; barra inferior com Painel, Agenda, Projetos, Estúdio e "Mais"; janela "Mais" (Tarefas, Cotações, Financeiro, Instagram); contador de Cotações; "Avisos, N novos"; título da página; Esc e Tab dentro da janela; foco volta ao botão |
| Novo | abrir pelo botão em cada tela e o tipo já escolhido (Agenda = compromisso, Cotações = cotação, Financeiro = conta, projeto aberto = projeto preenchido); os quatro tipos com seus campos e rótulos; "Salvo"; para onde cada tipo leva depois de salvar |
| Painel | quatro indicadores e para onde cada um leva; "Hoje"; pendências com ação ("Montar orçamento", "Ver conta", "Ver pedido", "Conferir"); estado sem pendências |
| Agenda | semana com "(hoje)"; compromisso e prazo; abrir evento; mudar o dia pelo seletor e arrastar; "<título> agora é <dia>"; evento sobreposto lado a lado; link para o projeto |
| Tarefas | contador "N tarefas abertas"; Lista e "Planner da semana"; campo de nova tarefa; grupos Hoje, Resto da semana, Sem dia; marcar feita (riscada); mover de dia; planner por dia |
| Cotações | grupos Pedidos novos, Orçamento a enviar, Aguardando o cliente, Aceitos; detalhe; prazo e "Prazo definido. Aviso marcado para um dia antes"; quatro valores e total; "Orçamento marcado como enviado"; fechar e "Projeto criado"; "Tarefa criada para quinta"; cotação aceita |
| Projetos e projeto | cartões com etapa; abas Visão geral, Arquivos e Financeiro; carimbo (Cliente, Área, Local, Próximo marco); etapas Concluída, Em andamento, A fazer; tarefas, compromissos e contas do projeto; arquivos, janela do arquivo (PDF mostra, outro formato oferece baixar), "Download iniciado (simulação)"; envio de arquivo e "Arquivo de exemplo enviado" |
| Financeiro | resumo (Recebido, A receber, Pago, A pagar, Saldo previsto); alternar A receber e A pagar; estados Em aberto, Em atraso, Recebida, Paga; "Registrar recebimento" com "Recebimento registrado"; "Marcar como paga" com "Conta marcada como paga"; "Baixa desfeita"; nota fiscal na conta recebida e janela da nota |
| Instagram | quatro barras com valor; Conta (Seguidores, Visualizações, Interações, Visitas ao perfil); "O que mais funcionou"; roteiros Ver e Fechar; cenas; "Criar tarefa de gravação", "Tarefa criada para sexta" e "Está nas suas tarefas" |

Fora da lista: Estúdio, Revisão, Marcenaria, "Pedir ao agente" e aba "Agentes" (Grill Q1).

## Diferenças já conhecidas e aceitas

Não precisam ser reabertas; entram no PR só se algo novo aparecer: nota fiscal registrada à mão em vez de "(simulação)" (031); Instagram sem texto de análise fixo e com subtítulo próprio (032); dados reais no lugar dos de exemplo (R1); download e envio de arquivo reais, sem o "(simulação)" e o "Arquivo de exemplo" do protótipo (004).

## Teste

- `frontend/tests/conferencia.spec.ts`: segue o padrão dos testes do repositório (ex.: `painel.spec.ts`): simula `/api/*` com `page.route`, com fixtures equivalentes às do exemplo, só no arquivo do teste, e datas calculadas a partir de hoje. Reaproveita os helpers de `page.route` já existentes nos testes; o que não existir é criado no próprio arquivo.
- Percorre as linhas da tabela no computador (1280 px) e no celular (390 px) e confere os textos de interface.
- Linha ainda não conferida fica em `test.fixme` num grupo por tela; ao conferir a tela, a task troca o `fixme` por teste ativo. Diferença aceita vira linha com a expectativa do sistema (não é ignorada).
- Prints do celular só da janela visível, rolando a tela, nunca `fullPage` (`docs/arquitetura.md`).
- Nome de arquivo sem colisão de maiúscula (`docs/arquitetura.md`).

## Resultado da conferência (diferenças para o PR)

Corrigidas: Cotações mostrava só o resultado na tela, sem as mensagens do protótipo; agora dizem "Prazo definido. Aviso marcado para um dia antes", "Orçamento marcado como enviado" e "Tarefa criada para <dia>" (dia de amanhã, como no protótipo "quinta").

Diferenças que ficam (tela, protótipo, sistema, motivo):

| Tela | Protótipo | Sistema | Motivo |
|---|---|---|---|
| Navegação | oito itens | mais "Equipe" para a titular | feature de equipe (acesso), fora do protótipo |
| Navegação, Painel | "Estúdio 2" com trabalhos prontos e "Conferir" | idem quando há trabalho pronto; sem exemplo no teste | Estúdio fora do escopo |
| Avisos | "Nenhum aviso novo" (consta no Solutions) | "Nada esperando decisão. Bom momento para olhar os projetos." | é o texto real do protótipo (`semPendencias`) |
| Novo | "Dia" é seletor de segunda a sexta; "De quem ou para quem" fixo | "Dia" é data; rótulo "De quem"/"Para quem" conforme o tipo; campos "Do que se trata" e "Repetição" | calendário real e regras de conta das features 024 e 025 |
| Painel | "Orçamento de..." sem rótulo de hora | rótulo "Orçam." na lista Hoje | decisão da feature 030 |
| Agenda | sem navegação de semana | "Anterior", "Hoje", "Próxima" | semana real em vez de fixa |
| Tarefas | três grupos | grupo extra "Mais adiante" | tarefa fora da semana não existe no protótipo |
| Mensagem "Salvo" | mensagens específicas por ação | "Salvo" e recados já existentes nas demais ações | decisão das features 024 a 029 |
| Cotações | prazo escolhido num seletor com duas datas | campo de data | calendário real (feature 027) |
| Cotações | detalhe sempre com todos os valores | "Ver por etapa" em cotação enviada ou aceita | decisão da feature 027 |
| Projeto | download e envio simulados ("Download iniciado (simulação)", "Arquivo de exemplo enviado") | arquivo real, com versões | feature 004 (já aceita acima) |
| Projeto | aba Financeiro com contas do projeto | "Parcelas de <mês>", com "(3/5)" | decisão da feature 029 |
| Financeiro | "Nota fiscal emitida (simulação)" | "Emitir nota fiscal" abre a janela de registro à mão, com "Nota registrada" | feature 031 (já aceita acima) |

Achado fora de escopo (não corrigido, é regra de tela de feature concluída): em Cotações, ao digitar o último valor e clicar direto em "Marcar como enviado", o campo salva ao sair e o botão fica desabilitado durante o salvamento, o que pode perder o primeiro clique. O teste de conferência sai do campo antes de clicar.

Limitações registradas (R3): o envio de arquivo e o download são reais e não têm linha igual ao protótipo ("Arquivo de exemplo enviado", "Download iniciado (simulação)"); o teste confere a lista, a janela do arquivo (PDF abre, outro formato oferece "Baixar") e o botão de envio, sem enviar arquivo. Corrigido na conferência: o recado "Salvo" ficava por cima do recado da ação no celular; agora fica acima dele.
