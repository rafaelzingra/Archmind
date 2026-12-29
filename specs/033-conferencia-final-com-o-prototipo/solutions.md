# Solutions: 033 - Conferência final com o protótipo

Sem API nem tabela nova. Só interface, textos e um teste. Regras e critérios na [spec](spec.md).

## Como a conferência é feita

1. Para cada tela, abre-se `telas.html` e `comportamento.js` e compara-se com o sistema em `docker compose up --build`, com dados semeados pelo teste (R1).
2. Cada linha da lista abaixo recebe: igual, corrigida (commit) ou diferença (PR).
3. As correções ficam em `frontend/src/` (componentes e estilos das telas). Backend só muda se um texto de erro ou de resposta aparecer na tela.

## Lista de conferência

Cada linha vale para computador e celular. Texto exato: o de `comportamento.js`.

| Tela | Ações e janelas a percorrer |
|---|---|
| Navegação | itens do menu na ordem Painel, Agenda, Tarefas, Cotações, Projetos, Estúdio, Financeiro, Instagram; barra inferior com Painel, Agenda, Projetos, Estúdio e "Mais"; janela "Mais" (Tarefas, Cotações, Financeiro, Instagram); contador de Cotações; "Avisos, N novos"; título da página; Esc e Tab dentro da janela; foco volta ao botão |
| Novo | abrir pelo botão em cada tela e o tipo já escolhido (Agenda = compromisso, Cotações = cotação, Financeiro = conta, projeto aberto = projeto preenchido); os quatro tipos com seus campos e rótulos; "Salvo"; para onde cada tipo leva depois de salvar |
| Painel | quatro indicadores e para onde cada um leva; "Hoje"; pendências com ação ("Montar orçamento", "Ver conta", "Ver pedido", "Conferir"); estado sem pendências |
| Agenda | semana com "(hoje)"; compromisso e prazo; abrir evento; mudar o dia pelo seletor e arrastar; "<título> agora é <dia>"; evento sobreposto lado a lado; link para o projeto |
| Tarefas | contador "N tarefas abertas"; Lista e "Planner da semana"; campo de nova tarefa; grupos Hoje, Resto da semana, Sem dia; marcar feita (riscada); mover de dia; planner por dia |
| Cotações | grupos Pedidos novos, Orçamento a enviar, Aguardando o cliente, Aceitos; detalhe; prazo e "Prazo definido. Aviso marcado para um dia antes"; quatro valores e total; "Orçamento marcado como enviado"; fechar e "Projeto criado"; "Tarefa criada para quinta"; cotação aceita |
| Projetos e projeto | cartões com etapa; abas Visão geral, Arquivos e Financeiro; carimbo (Cliente, Área, Local, Próximo marco); etapas Concluída, Em andamento, A fazer; tarefas, compromissos e contas do projeto; arquivos, janela do arquivo (PDF mostra, outro formato oferece baixar), "Download iniciado" |
| Financeiro | resumo (Recebido, A receber, Pago, A pagar, Saldo previsto); alternar A receber e A pagar; estados Em aberto, Em atraso, Recebida, Paga; "Registrar recebimento" e "Marcar como paga"; "Baixa desfeita"; nota fiscal na conta recebida e janela da nota |
| Instagram | quatro barras com valor; Conta (Seguidores, Visualizações, Interações, Visitas ao perfil); "O que mais funcionou"; roteiros Ver e Fechar; cenas; "Criar tarefa de gravação", "Tarefa criada para sexta" e "Está nas suas tarefas" |

Fora da lista: Estúdio, Revisão, Marcenaria, "Pedir ao agente" e aba "Agentes" (Grill Q1).

## Diferenças já conhecidas e aceitas

Não precisam ser reabertas; entram no PR só se algo novo aparecer: nota fiscal registrada à mão em vez de "(simulação)" (031); Instagram sem texto de análise fixo e com subtítulo próprio (032); dados reais no lugar dos de exemplo (R1).

## Teste

- `frontend/tests/conferencia.spec.ts`: semeia os dados de exemplo pela API (uma função só do teste), percorre as linhas da tabela no computador (1280 px) e no celular (390 px) e confere os textos de interface.
- Prints do celular só da janela visível, rolando a tela, nunca `fullPage` (`docs/arquitetura.md`).
- Nome de arquivo sem colisão de maiúscula (`docs/arquitetura.md`).
