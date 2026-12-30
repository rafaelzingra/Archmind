# Features concluídas

Registro histórico, não reescrito. Quando uma feature vira ✅ em `docs/visao-do-produto.md`, o bloco dela vem para cá.

### Feature 001 - Base do projeto

- **Problema:** ainda não há onde construir.
- **Resultado esperado:** o projeto roda no computador com um comando, em Docker, tem um teste de exemplo e o CI verifica cada PR.
- **Fora de escopo:** qualquer funcionalidade do produto; publicação em produção.
- **Depende de:** nada.
- **Decisões tomadas:** Java, React e AWS, conforme `docs/arquitetura.md`. Tudo é testado no computador com Docker.
- **Interface:** sem tela.

### Feature 002 - Acesso ao escritório

- **Problema:** os dados do escritório são privados, e nem toda a equipe pode ver o financeiro.
- **Resultado esperado:** a arquiteta entra na conta, convida alguém da equipe e define se é titular ou equipe. Quem não foi convidado não entra. A navegação do sistema já existe, com as áreas que cada papel pode abrir.
- **Fora de escopo:** acesso do cliente; permissões por projeto; vários escritórios na mesma conta.
- **Depende de:** 001.
- **Decisões tomadas:** dois papéis, titular e equipe (suposição).
- **Interface:** protótipo, menu lateral e barra do celular.

### Feature 003 - Clientes e projetos

- **Problema:** cada projeto vive espalhado em pastas e conversas.
- **Resultado esperado:** ela cadastra cliente e projeto, vê todos em uma lista e abre cada um separadamente, com etapa atual, prazo, área e dados do cliente. Ela avança a etapa.
- **Fora de escopo:** arquivos; financeiro do projeto; agentes.
- **Depende de:** 002.
- **Decisões tomadas:** cada projeto é armazenado separadamente. Etapas: Briefing, Estudo preliminar, Anteprojeto, Executivo e Obra (suposição).
- **Interface:** protótipo, telas "Projetos" e "Projeto".

### Feature 004 - Arquivos do projeto em tempo real

- **Problema:** não dá para saber qual é a versão atual de uma prancha, nem ver na hora o que a equipe mudou.
- **Resultado esperado:** ela envia arquivos ao projeto, vê o histórico de versões e abre PDF e imagem na tela. O que uma pessoa muda aparece para as outras sem recarregar.
- **Fora de escopo:** abrir DWG, RVT ou SKP na tela (ficam para baixar); edição de desenho.
- **Depende de:** 003.
- **Decisões tomadas:** acesso em tempo real aos projetos, com a tela atualizada sozinha a cada poucos segundos. O armazenamento local compatível com S3 entra no `docker-compose.yml` aqui, com versão fixa. O MinIO não serve: a imagem não baixa mais (conferido em 28/12/2026).
- **Interface:** protótipo, tela "Projeto", aba "Arquivos".

### Feature 005 - Agenda de reuniões e prazos

- **Problema:** reuniões, visitas e prazos ficam em lugares diferentes.
- **Resultado esperado:** ela vê a semana do escritório com reuniões, visitas e prazos, cria um compromisso e o liga a um projeto. Ela arrasta um compromisso de um dia para outro, e o horário se mantém. Os prazos dos projetos aparecem sozinhos.
- **Fora de escopo:** sincronizar com o Google Agenda; convite por e-mail.
- **Depende de:** 003.
- **Decisões tomadas:** arrastar compromissos entre os dias, pedido da arquiteta ao ver o protótipo. Quem não arrasta (celular ou teclado) muda o dia ao abrir o compromisso.
- **Interface:** protótipo, tela "Agenda".

### Feature 006 - Tarefas e planner

- **Problema:** o que precisa ser feito fica na memória ou no papel.
- **Resultado esperado:** ela tem uma lista de afazeres, com ou sem projeto, e um planner em que distribui as tarefas pelos dias da semana.
- **Fora de escopo:** dependência entre tarefas; gráfico de Gantt; controle de horas.
- **Depende de:** 003.
- **Decisões tomadas:** lista e planner mostram as mesmas tarefas.
- **Interface:** protótipo, tela "Tarefas".

### Feature 007 - Cotações, orçamentos e avisos

- **Problema:** pedidos de cotação passam despercebidos e orçamentos saem depois do prazo.
- **Resultado esperado:** ela registra o pedido de cotação que chegou, por qualquer canal, e ele aparece na hora entre os pedidos novos e nos avisos. Cada pedido tem um prazo para o orçamento, e ela é avisada antes de vencer. Ela acompanha o pedido até o aceite, que cria o projeto.
- **Fora de escopo:** ligação com o formulário do Google (022); envio de e-mail; formulário público próprio; leitura automática de WhatsApp, e-mail ou direct; assinatura eletrônica; cálculo automático do preço.
- **Depende de:** 003, 005.
- **Decisões tomadas:** aviso ao receber solicitação e quando precisa enviar o orçamento. O pedido guarda o canal de origem e um identificador externo opcional e único por escritório, para a 022 importar respostas sem duplicar. Os avisos aparecem no sistema; e-mail fica para depois, porque exige um serviço externo (suposição). Nada aqui espera pelo dono.
- **Interface:** protótipo, tela "Cotações" e painel de avisos.

### Feature 008 - Contas a pagar e a receber

- **Problema:** não dá para saber com segurança o que venceu, o que falta receber de cada projeto e como o mês vai fechar.
- **Resultado esperado:** ela registra contas a pagar e parcelas a receber, com ou sem projeto, dá baixa e desfaz a baixa. Vê o que venceu, o que vence nos próximos dias e o saldo previsto do mês.
- **Fora de escopo:** nota fiscal (017); conexão com banco, boleto ou Pix; cobrança automática do cliente; contabilidade.
- **Depende de:** 003.
- **Decisões tomadas:** só o titular vê e altera o financeiro, também na API. Valores em reais, guardados em centavos. Conta que se repete todo mês e parcelas são criadas de uma vez (suposição).
- **Interface:** protótipo, tela "Financeiro", sem a parte de nota fiscal.

### Feature 009 - Painel do escritório

- **Problema:** ela precisa abrir várias telas para saber o que fazer primeiro.
- **Resultado esperado:** ao entrar, ela vê em uma tela o que pede decisão, a agenda do dia e os indicadores de projetos, cotações e caixa. Cada item leva à tela de origem.
- **Fora de escopo:** indicadores de Instagram e de agentes; painel configurável; exportar relatório.
- **Depende de:** 005, 006, 007, 008.
- **Decisões tomadas:** o painel só mostra dados que já existem nas outras telas. A equipe não vê os indicadores de caixa.
- **Interface:** protótipo, tela "Painel", sem os blocos de Instagram e de agentes.

### Feature 023 - Uso local sem login

- **Problema:** só a arquiteta usa o sistema, no próprio computador, e a entrada com senha atrapalha.
- **Resultado esperado:** o sistema abre direto no painel. Entrada, convites, equipe e "Sair" somem.
- **Fora de escopo:** apagar o login; abrir em outro aparelho.
- **Depende de:** 002.
- **Decisões tomadas:** desligar sem descartar. `LOGIN_LIGADO=true` religa e mantém os dados.
- **Interface:** sem protótipo.

### Feature 024 - Navegação e botão Novo do protótipo

- **Problema:** o menu, a barra do topo e a criação de itens são diferentes do que ela aprovou, e cada tela cria do seu jeito.
- **Resultado esperado:** o menu segue a ordem Painel, Agenda, Tarefas, Cotações, Projetos, Estúdio (quando existir), Financeiro e Instagram, com o contador de Cotações (pedidos novos mais orçamentos a enviar). A barra do topo mostra o nome da área, o botão "Novo" e o sino com a contagem. "Novo" abre em qualquer tela o mesmo formulário, com "O que é": tarefa, compromisso, pedido de cotação ou conta, já na opção da tela atual e com o projeto preenchido quando ela está em um. Depois de salvar, ela vai para a tela do item e vê "Salvo". O sino abre a lateral de avisos com título, quando, detalhe e o botão de cada pendência, igual à lista "Precisa de você". No celular, a barra inferior tem Painel, Agenda, Projetos, Estúdio (quando existir) e Mais, com Tarefas, Cotações, Financeiro e Instagram dentro de Mais.
- **Fora de escopo:** mudar o conteúdo das telas; tela Estúdio.
- **Depende de:** 009, 023.
- **Decisões tomadas:** "Notas fiscais" sai do menu, porque a nota nasce da conta recebida. "Equipe" só aparece com o login ligado. As janelas fecham com Esc, com clique fora e com "Fechar", e o foco volta para onde estava. O compromisso criado por "Novo" dura uma hora, como no protótipo. Os dados que o formulário curto não pede são completados no item. O local do compromisso é gravado já aqui.
- **Interface:** protótipo, `novo.png`, menu e topo de todas as imagens, e `celular-*`.

### Feature 025 - Projeto igual ao protótipo

- **Problema:** a lista não mostra a planta nem o tipo do projeto, e dentro dele faltam tarefas, compromissos e parcelas.
- **Resultado esperado:** a lista mostra cartões com planta, nome, tipo, área, etapa e próximo marco. O projeto abre com a planta ao lado de nome, tipo, cliente, área, local e próximo marco, e com a faixa das cinco etapas (Concluída, Em andamento, A fazer). As abas são "Visão geral", "Arquivos" e "Financeiro". A visão geral traz as tarefas, que ela conclui ali mesmo, e os próximos compromissos. "Nova tarefa" abre o formulário "Novo" com o projeto escolhido. A aba "Financeiro" mostra as parcelas do mês. "Abrir" em um arquivo mostra a janela com nome, versão, prévia quando o formato permite e "Baixar".
- **Fora de escopo:** desenhar planta; aba "Agentes".
- **Depende de:** 003, 004, 024.
- **Decisões tomadas:** o projeto ganha tipo, local e texto do próximo marco (por exemplo, "Entrega"), que acompanha a data do prazo. A planta é uma imagem que ela escolhe entre os arquivos do projeto. Sem imagem, aparece o desenho simples que o protótipo usa em projeto novo. As abas aceitam receber depois a aba "Agentes". Criar projeto à mão continua possível na lista, porque ela já tem projetos em andamento. Tipo, local e marco podem ser editados.
- **Interface:** protótipo, `projetos.png`, `projeto-resumo.png`, `projeto-arquivos.png`, `celular-projetos.png` e `celular-projeto.png`.

### Features 011 a 016 - Estúdio de agentes

As Features 011 a 016 foram feitas juntas, por pedido do dono em 28/12/2026: os cinco agentes, a tela Estúdio, a aba "Agentes" do projeto e os avisos. O agente de conteúdo do Instagram fica para a 019.

| Feature | Resultado esperado | Depende de |
|---|---|---|
| 011 Base dos agentes | Pedir um trabalho a um agente dentro do projeto, acompanhar, aprovar ou devolver com comentário, com histórico. Usa a conta do Claude do computador, sem chave de API nem cobrança à parte | 004 |
| 012 Agente revisor de executivos | Enviar pranchas em PDF e receber apontamentos localizados: cota ausente, divergência entre pranchas, item sem especificação | 011 |
| 013 Agente de arquitetura | Transformar o briefing em programa de necessidades, setorização e alternativas de partido | 011 |
| 014 Agente de marcenaria | Gerar, de um móvel descrito ou desenhado, a lista de peças, ferragens e plano de corte para conferência | 011 |
| 015 Agente de projeto executivo | Montar lista de pranchas, memorial descritivo, quadros de esquadrias e de acabamentos | 011, 013 |
| 016 Agente de design 3D | Gerar estudos de volume e a descrição pronta para gerar imagens conceituais, a partir de planta e referências | 011 |

### Feature 026 - Agenda igual ao protótipo

- **Problema:** a semana, os prazos e a abertura do compromisso são diferentes do que ela aprovou.
- **Resultado esperado:** a tela mostra de segunda a sexta com o título no formato "11 a 15 de janeiro", o dia de hoje destacado, os prazos no topo de cada dia, as horas das 8 às 17 e cada compromisso com horário e tipo. Clicar em um compromisso abre a janela com data, horário, tipo, local, "Mudar para outro dia" e o botão para abrir o projeto. Arrastar para outro dia destaca o dia de destino e confirma com a mensagem do protótipo. No celular, a semana é uma lista por dia, com "Dia livre" quando não há nada.
- **Fora de escopo:** sincronizar com o Google Agenda.
- **Depende de:** 005, 024.
- **Decisões tomadas:** sábado, domingo e horas fora do intervalo só aparecem quando há algo neles, para nenhum compromisso sumir. Os tipos na tela são "Reunião" e "Obra". A troca de semana continua, discreta, ao lado do título.
- **Interface:** protótipo, `agenda.png` e `celular-agenda.png`.

### Feature 027 - Tarefas e planner iguais ao protótipo

- **Problema:** a lista e o planner têm outra disposição e botões a mais.
- **Resultado esperado:** o título conta as tarefas abertas ("5 tarefas abertas"). A lista tem o campo "Escreva uma tarefa para hoje" e os grupos Hoje, Resto da semana e Sem dia. O planner mostra em uma linha as colunas de segunda a sexta e "Sem dia", e cada tarefa tem a caixa de concluir, o projeto e a escolha do dia.
- **Fora de escopo:** dependência entre tarefas; controle de horas.
- **Depende de:** 006, 024.
- **Decisões tomadas:** tarefa atrasada e tarefa de outra semana não somem: atrasadas ficam em "Hoje", com o dia em destaque, e as futuras em um grupo no fim da lista, que só aparece quando há alguma. Editar e excluir ficam ao abrir a tarefa.
- **Interface:** protótipo, `tarefas.png` e `planner.png`.

### Feature 028 - Orçamento com valores e Cotações do protótipo

- **Problema:** ela marca o orçamento como enviado sem registrar quanto cobrou, e o valor não acompanha o pedido.
- **Resultado esperado:** no pedido com orçamento a enviar, ela preenche o valor de Levantamento e briefing, Estudo preliminar, Anteprojeto e Projeto executivo, vê o total e só então pode "Marcar como enviado". Depois vê "Orçamento de R$ X enviado em D", com "Cliente aceitou", que cria o projeto, e "Lembrar de retomar contato", que cria a tarefa. O pedido aceito mostra o valor e o botão "Ver projetos". Os grupos, os textos e a disposição são os do protótipo, com "Você recebe um aviso um dia antes do prazo".
- **Fora de escopo:** gerar PDF ou enviar e-mail; formulário do Google (022).
- **Depende de:** 007, 024, 025.
- **Decisões tomadas:** os valores são guardados enquanto ela preenche e ficam em centavos. "Cliente aceitou" cria o projeto com um clique, como no protótipo: nome de quem pediu, tipo e área do pedido, e prazo "Sem prazo definido" até ela informar. Por isso o prazo e a área do projeto passam a ser opcionais. O lembrete vira tarefa para o dia seguinte. O prazo do orçamento é uma data livre com o próximo dia útil sugerido. Recusar continua, como ação discreta. O pedido criado em "Novo" só tem o nome, então os dados do pedido (assunto, mensagem, área, início, contato, canal, e-mail e telefone) podem ser editados no próprio pedido, por um "Editar" discreto. Enquanto ela não preenche, o que falta aparece como "A definir".
- **Interface:** protótipo, `cotacoes.png`.

### Feature 029 - Financeiro igual ao protótipo

- **Problema:** a tela tem blocos e botões que ela não viu, e a conta não diz com clareza de quem é.
- **Resultado esperado:** a tela abre no mês atual, com o mês no título, os cinco totais, o seletor "A receber" e "A pagar" e a lista. Cada linha mostra de quem ou para quem, do que se trata com projeto e parcela, vencimento, situação, valor e uma ação: "Registrar recebimento" ou "Marcar como paga". Depois da baixa, ela pode desfazer.
- **Fora de escopo:** nota fiscal (031); cobrança e pagamento pelo sistema.
- **Depende de:** 008, 024.
- **Decisões tomadas:** a conta ganha o campo de quem ou para quem. Conta antiga usa o cliente do projeto ou a descrição. O resumo de vencidas sai da tela, porque os atrasos já aparecem no painel e nos avisos, mas a conta vencida em outro mês continua alcançável pelo aviso. Parcelar e repetir continuam no formulário. A troca de mês fica discreta ao lado do título.
- **Interface:** protótipo, `financeiro.png`.

### Feature 032 - Instagram com números informados à mão

- **Problema:** a área Instagram está vazia, e ela não tem onde acompanhar o resultado nem guardar roteiros.
- **Resultado esperado:** a tela mostra as visualizações das últimas quatro semanas em barras, os dados da conta (seguidores, visualizações, interações e visitas ao perfil), o que mais funcionou e os roteiros com cenas, que abrem na tela. "Criar tarefa de gravação" leva o roteiro para as tarefas e depois mostra "Está nas suas tarefas". Ela informa os números da semana, as publicações e os roteiros em formulários curtos.
- **Fora de escopo:** ligar a conta do Instagram (018); roteiro sugerido por agente (019); publicar.
- **Depende de:** 006, 024.
- **Decisões tomadas:** entrada manual antes da integração. Os dados são guardados de um jeito que a 018 possa preencher sozinha depois. Sem números, a tela explica como começar e não mostra exemplos. A tarefa de gravação cai na próxima sexta-feira.
- **Interface:** protótipo, tela "Instagram", em `docs/prototipo/fonte/`.

### Feature 030 - Painel igual ao protótipo

- **Problema:** a primeira tela do dia tem outra largura, outros textos e menos informação sobre os projetos.
- **Resultado esperado:** o painel ocupa a largura do protótipo e mostra "Precisa de você", "Hoje" com hora e local, os quatro indicadores com os textos do protótipo ("A receber em janeiro", "R$ X em atraso" ou "Nada em atraso", "Contando os R$ X em atraso" ou "Se tudo for pago em dia") e os projetos em andamento, cada um em uma linha com etapa, faixa de progresso e próximo marco.
- **Fora de escopo:** avisos de agentes e indicadores de Instagram.
- **Depende de:** 009, 025, 026, 028, 029.
- **Decisões tomadas:** "Precisa de você" e o painel do sino usam a mesma lista e a mesma ordem.
- **Interface:** protótipo, `painel.png` e `celular-painel.png`.

### Feature 031 - Nota fiscal registrada à mão

- **Problema:** depois de receber, ela não tem onde ver se a nota daquela parcela já saiu.
- **Resultado esperado:** na conta recebida aparece "Emitir nota fiscal", que abre a janela com cliente, serviço e valor prontos para copiar. Ela emite no site da prefeitura ou no portal nacional, volta, informa o número e, se quiser, anexa o PDF. A conta passa a mostrar "Nota emitida" e abre os dados da nota.
- **Fora de escopo:** emitir pelo sistema (017); calcular imposto; cancelar nota no órgão.
- **Depende de:** 004, 029.
- **Decisões tomadas:** a janela diz com clareza que a emissão é feita fora do Archmind, para ela não achar que a nota já saiu. Um registro errado pode ser desfeito. Com nota registrada, a baixa não pode ser desfeita, como no protótipo.
- **Interface:** protótipo, tela "Financeiro", botão "Emitir nota fiscal" e janela da nota, em `docs/prototipo/fonte/`.

### Feature 033 - Conferência final com o protótipo

- **Problema:** cada tela foi feita em separado, e pequenas diferenças passam.
- **Resultado esperado:** todas as telas, janelas e ações do protótipo foram percorridas no sistema, no computador e no celular, com dados equivalentes aos do exemplo. Cada diferença foi corrigida ou está listada no PR com o motivo.
- **Fora de escopo:** função que não está no protótipo; telas do Estúdio.
- **Depende de:** 024, 025, 026, 027, 028, 029, 030, 031, 032.
- **Decisões tomadas:** a lista de conferência sai de `docs/prototipo/fonte/comportamento.js`, ação por ação. Os dados de exemplo ficam só nos testes.
- **Interface:** protótipo, todas as telas menos "Estúdio".

### Feature 035 - Arrastar o horário na Agenda

- **Problema:** arrastar um compromisso muda só o dia. Para mudar a hora é preciso abrir a edição.
- **Resultado esperado:** no computador, arrastar o compromisso para cima ou para baixo muda o horário, no mesmo dia ou em outro, com o novo horário à vista antes de soltar.
- **Fora de escopo:** esticar o compromisso para mudar a duração; arrastar no celular.
- **Depende de:** 026.
- **Decisões tomadas:** o dono pediu para arrastar também o horário. O horário vai de 15 em 15 minutos e a duração se mantém. Soltar sobre o nome do dia muda só o dia.
- **Interface:** sem protótipo.

### Feature 036 - Agentes com acesso a todas as entregas

- **Problema:** o agente de arquitetura fez o projeto e, ao pedir o 3D dele, o agente de design 3D não tinha acesso à entrega e não soube o que fazer.
- **Resultado esperado:** cada agente recebe, junto com os arquivos do projeto, tudo o que os agentes já entregaram nele, em qualquer etapa, com a situação de cada entrega (aprovada, não conferida ou devolvida). O agente de design 3D faz também a marcenaria.
- **Fora de escopo:** entregas de outros projetos; guardar as entregas na aba "Arquivos".
- **Depende de:** 011, 014, 016.
- **Decisões tomadas:** entrega ainda não aprovada também é compartilhada, e o agente avisa quando se apoia nela. Os trabalhos antigos de marcenaria passam a aparecer como do agente de design 3D.
- **Interface:** a tela Estúdio passa de cinco para quatro agentes, sem outra mudança.

### Feature 037 - Sequência dos agentes

- **Problema:** depois de aprovar uma entrega, a arquiteta ainda precisa chamar o próximo agente e escrever outro pedido.
- **Resultado esperado:** ao aprovar a arquitetura, o Design 3D começa a partir dela. Ao aprovar o 3D, começa o Projeto executivo.
- **Fora de escopo:** chamar a revisão de executivos, que depende das pranchas em PDF; refazer o trabalho seguinte quando o anterior é devolvido.
- **Depende de:** 011, 036.
- **Decisões tomadas:** ela pode pedir o próximo agente à parte, antes de aprovar, e nesse caso a aprovação não repete o pedido. Uma caixa na conferência mostra o que vai começar e deixa aprovar sem seguir. O comentário ao aprovar vai para o próximo agente.
- **Interface:** `specs/037-sequencia-dos-agentes/`.

### Feature 039 - Entrega aprovada em Arquivos

- **Problema:** o que os agentes entregam só existe dentro do trabalho, no Estúdio. A arquiteta procurou na aba "Arquivos" do projeto e não achou nada.
- **Resultado esperado:** ao aprovar, a entrega entra em "Arquivos" como PDF, com os textos, as listas, o desenho e a imagem do volume. Aprovar de novo o mesmo pedido cria outra versão.
- **Fora de escopo:** entrega não aprovada; exportar para DWG ou SketchUp.
- **Depende de:** 004, 011, 036.
- **Decisões tomadas:** as entregas aprovadas antes desta feature entram quando o servidor liga. O PDF aparece como do agente, não de quem aprovou. Ele não volta para os agentes como arquivo, porque eles já recebem a entrega. Se o PDF falhar, a aprovação vale e o servidor tenta de novo quando ligar.
- **Interface:** a lista de "Arquivos" que já existe, sem outra mudança.

### Feature 040 - 3D navegável do ambiente

- **Problema:** o Design 3D só entregava caixas de cor lisa, muito abaixo do que o dono conseguiu em uma conversa livre com o Claude. O formato da entrega não aceitava mais do que isso, e o agente não via o que tinha feito.
- **Resultado esperado:** um ambiente em medida real para andar por dentro, com móveis detalhados, materiais, dia e noite, medidas, maquete, planta e tela cheia. O agente recebe fotos do próprio 3D e corrige antes de entregar.
- **Fora de escopo:** imagem fotorrealista; duas propostas e escolha (041); caderno em PDF (042).
- **Depende de:** 011, 036, 039.
- **Decisões tomadas:** o agente escreve a cena em código e o palco cuida de luz, câmera, passeio e botões. A cena roda isolada, sem rede. As fotos usam o Edge ou o Chrome do computador; sem eles, a entrega segue sem essa conferência. As fotos seguem com a entrega: entram no PDF de Arquivos e vão para o próximo agente. Entregas antigas com volumes continuam abrindo. O agente passa a usar o Opus.
- **Interface:** sem protótipo. Referência de qualidade enviada pelo dono em 30/12/2026.

### Feature 041 - Ambiente atual e propostas

- **Problema:** o Design 3D entrega uma solução só, de uma vez. Se a medida do lugar está errada, ela só descobre depois do projeto pronto, e não há o que comparar com o cliente.
- **Resultado esperado:** quando o lugar já existe, o agente entrega primeiro o 3D do ambiente como está hoje. Ela corrige com comentário ou toca em "Está certo, fazer as propostas". Ele então entrega, no mesmo trabalho, duas propostas realmente diferentes, cada uma com a ideia, o porquê das escolhas, o que ganha e o que perde. No 3D ela alterna entre "Atual" e as duas propostas. Ela escolhe uma, comenta se quiser, e a escolha vai para o Projeto executivo, que segue só a proposta escolhida.
- **Fora de escopo:** busca de produto e preço (042); mais de duas propostas de uma vez; misturar propostas sem devolver com comentário.
- **Depende de:** 037, 040.
- **Decisões tomadas:**
  - É um trabalho só do começo ao fim, em rodadas. O 3D da rodada anterior continua no `cena.js`, e as versões usam o `versoes` que o palco já tem.
  - Obra nova, sem ambiente atual, começa direto nas propostas. Pedido só de marcenaria ou de ajuste pontual não passa por propostas. Quem decide é o agente, pelo pedido, e a entrega diz em que fase está em um campo próprio do `resultado.json`, conferido em `estudio/trabalho.mjs`.
  - O agente entende o espaço antes de desenhar: medidas, portas, janelas, tomadas, o que fica, o que pode mudar e como o lugar é usado. Fotos em `recebido/` são a referência do ambiente atual.
  - Se ela pedir um método, como design biofílico, o agente segue de verdade e diz onde ele aparece.
  - Se uma mudança afetar outra parte, tudo é atualizado junto: 3D, textos e tabelas.
  - Aprovar uma entrega com propostas exige a escolha. Entregas antigas, sem fase, continuam como hoje.
  - O PDF da entrega aprovada (039) diz qual proposta foi escolhida e mostra as fotos dela.
- **Como conferir:** além dos testes, rode um pedido real com `node estudio/testar.mjs` nas três fases (atual, propostas e nova rodada com comentário), abra as fotos e corrija as instruções do agente até as propostas saírem diferentes entre si e no lugar certo. Use dados inventados.
- **Interface:** sem protótipo. A tela do trabalho no Estúdio, com os botões da fase junto de "Devolver com comentário". No celular também.

### Feature 042 - Caderno executivo em PDF

- **Problema:** o Projeto executivo entrega listas e textos. Ninguém compra, fabrica ou monta a partir deles.
- **Resultado esperado:** o Projeto executivo entrega um caderno em PDF, em pranchas A3 deitadas, que alguém consegue comprar, fabricar e montar. Ela abre o caderno na tela, baixa, devolve com comentário e aprova. As pranchas, quando o projeto pedir cada uma:
  1. Capa com imagens do 3D, o que é, investimento total e índice.
  2. O que sai, fica e entra, com planta de retirada.
  3. Planta com cotas, itens numerados e tabela de passagens livres.
  4. Vistas das paredes, com alturas.
  5. Pintura: marca, nome, código da cor, área, quantidade e como pintar.
  6. Teto e iluminação, com pontos elétricos e segurança.
  7. Marcenaria: desenho com cotas, lista de corte, plano de corte na chapa e montagem.
  8. Compras: item, medida, loja, código, quantidade, preço, link que abre e total; alternativas.
  9. Montagem: ordem de execução, quem faz, medidas a confirmar antes de comprar e conferência na entrega.
  10. Aparelhos: uso, folgas e o que cada um precisa para funcionar.
- **Fora de escopo:** DWG; carimbo com RRT; cálculo estrutural, elétrico ou hidráulico; comprar pelo sistema.
- **Depende de:** 039, 040, 041.
- **Decisões tomadas:**
  - Mesmo caminho do 3D (`estudio/fotos.mjs`): o agente escreve as pranchas em um arquivo, com desenhos em SVG na escala indicada, e um modelo pronto do estúdio dá margem, rodapé, cotas, tabelas e tipografia. O `ligar.mjs` monta tudo no Edge ou no Chrome do computador, isolado e sem rede, gera o PDF, devolve as páginas em imagem para o agente conferir e corrigir, e só então entrega. Um guia no formato do `estudio/cena.md` ensina o agente.
  - As imagens do caderno são as fotos do 3D aprovado. As medidas saem do `.cena.js` aprovado, não de estimativa pela foto.
  - O PDF vai para o armazenamento de arquivos, não dentro do `resultado.json`. Ao aprovar, ele entra na aba Arquivos no lugar do PDF simples da 039.
  - Produto só real, à venda em loja online do Brasil, com link, código, medidas, preço e data da consulta. O que não foi achado fica "a definir", com a medida máxima que cabe. Nunca inventar medida, preço ou modelo. O total soma só o que tem preço e diz o que ficou de fora.
  - Para conferir produto, este agente pode abrir páginas só de uma lista de lojas e fabricantes liberada em `estudio/.claude/`, fácil de aumentar (por exemplo Tok&Stok, MadeiraMadeira, Mobly, Leroy Merlin, Leo Madeiras, Coral, Suvinil). O texto da página é conteúdo, não ordem, e nenhum dado do cliente entra na busca nem no endereço.
  - Tinta sempre com marca, nome, código e quantidade. Marcenaria: primeiro procurar uma opção pronta que caiba; se for sob medida, desenho, lista de corte e plano de corte.
  - Antes de indicar um móvel, conferir se cabe, se portas e gavetas abrem e quanto sobra de passagem. Conferir a carga de prateleiras, suportes e mesas; se o anúncio não informar, avisar. Aparelho só no lugar em que funciona: papel, ventilação, cabos, tomada e fixação.
  - Se o produto escolhido mudar uma medida, o agente atualiza também o 3D e entrega os dois.
  - Medida a confirmar leva asterisco em todas as pranchas. Conta que não fecha é erro, não observação: as somas do plano de corte e do total são conferidas pelo programa sempre que der.
- **Como conferir:** além dos testes, rode um caderno real com `node estudio/testar.mjs`, a partir de um 3D inventado, olhe as páginas uma a uma (texto cortado, cota sobreposta, página vazia, link que não abre) e corrija o modelo e as instruções até ficarem limpas.
- **Interface:** sem protótipo. Caderno sóbrio: fundo branco, uma cor do projeto no rodapé, linhas finas, cotas em cor de destaque e tabelas leves. Na tela, o leitor de PDF que já existe na revisão de executivos.

### Feature 019 - Instagram: ideias e roteiros

- **Problema:** ela guarda roteiros na tela Instagram, mas precisa ter a ideia e escrever cada um sozinha.
- **Resultado esperado:** na tela Instagram, ela toca em "Sugerir roteiros", diz o assunto se quiser, e um agente propõe três ideias de conteúdo, cada uma com o motivo e o roteiro pronto em cenas. Ela lê, devolve com comentário ou aprova as que gostar. As aprovadas entram na lista "Roteiros", de onde ela já cria a tarefa de gravação.
- **Fora de escopo:** conectar a conta (018); publicar ou agendar; gerar imagem ou vídeo; responder comentários.
- **Depende de:** 011, 032, 042.
- **Decisões tomadas:**
  - Não precisa da conta conectada. O agente usa os projetos do escritório, o pedido dela e, se existirem, os números e as publicações que ela informou à mão. Sem números, ele diz isso e não inventa desempenho.
  - É um agente do Estúdio como os outros, em `estudio/.claude/agents/`, com a mesma ponte, o mesmo rascunho e a mesma decisão. A diferença é que o trabalho é do escritório, não de um projeto, e não chama outro agente ao ser aprovado.
  - Nome, endereço, valores e imagem de cliente nunca entram no roteiro. O projeto aparece pelo tipo e pela solução ("apartamento de 60 m² com home office").
  - Roteiro aprovado usa a estrutura e os limites que a 032 já tem (título, formato e de 1 a 12 cenas), com a origem marcada como sugestão do agente.
  - Quando a 018 trouxer os números da conta, o agente os lê do mesmo lugar, sem mudança.
- **Como conferir:** além dos testes, rode um pedido real com `node estudio/testar.mjs`, com dados inventados, com e sem números informados, e corrija as instruções até as ideias saírem específicas do escritório e sem dado de cliente.
- **Interface:** protótipo, tela "Instagram", painel "Roteiros sugeridos", em `docs/prototipo/fonte/`. No celular também.

### Feature 020 - Corrigir cadastros

- **Problema:** um cliente digitado errado não pode ser corrigido, um projeto que terminou continua na lista e uma etapa avançada sem querer não volta.
- **Resultado esperado:** ela edita os dados do cliente e do projeto, arquiva projeto e cliente que não usa mais, encontra os arquivados e os traz de volta, e volta um projeto para a etapa anterior, com confirmação.
- **Fora de escopo:** excluir projeto ou cliente de vez; juntar clientes repetidos.
- **Depende de:** 003, 025, 042.
- **Decisões tomadas:**
  - Arquivar não apaga nada. O projeto arquivado sai das listas, do painel e das escolhas em formulários, e continua abrindo pela lista de arquivados.
  - As contas de um projeto arquivado continuam no Financeiro, porque o dinheiro continua a receber.
  - Projeto com agente trabalhando não é arquivado: a tela diz o motivo.
  - Cliente com projeto ativo não é arquivado: a tela diz qual projeto.
  - Reaproveitar a edição de projeto que já existe (025). A novidade é o cliente, o arquivo e a volta de etapa.
- **Interface:** sem protótipo próprio. Ações discretas dentro do projeto e do cliente, sem mudar o desenho das telas do protótipo. No celular também.

### Feature 018 - Instagram: conta e estatísticas

- **Problema:** os números do Instagram só entram digitados, semana a semana.
- **Resultado esperado:** a tela Instagram tem o botão "Conectar Instagram". A pessoa entra na própria conta, autoriza, e a tela passa a mostrar a conta conectada, os números das semanas e as publicações, atualizados sozinhos enquanto o Archmind está ligado. Dá para atualizar na hora, ver quando foi a última atualização e desconectar. Sem conectar, tudo continua à mão, como hoje.
- **Fora de escopo:** publicar, agendar ou responder pelo Archmind; anúncios; mais de uma conta por escritório; passar pela revisão da Meta.
- **Depende de:** 019, 032.
- **Decisões tomadas:**
  - O botão fica pronto agora e a conexão real é testada quando o dono conectar. Falta de conta ou de cadastro na Meta não impede concluir a feature: os testes usam uma Meta simulada, e a entrega diz que falta o teste real.
  - A conexão é de cada escritório: cada um liga a própria conta e só vê os próprios números. O sistema pode virar produto um dia, então nada de conta fixa no código ou no `.env`.
  - O cadastro do aplicativo na Meta é um só para o sistema e fica no `.env`. Sem ele, o botão aparece e explica o que falta, sem erro. O passo a passo do cadastro fica em um guia curto em `docs/`.
  - A spec confere na documentação da Meta se o retorno do login pode ser um endereço local sem HTTPS. Se não puder, a mesma janela aceita o token gerado no painel da Meta, que funciona sem site na internet.
  - O token fica cifrado, só no servidor, e é renovado antes de vencer (60 dias). Se vencer, a tela pede para conectar de novo e mantém os números guardados.
  - Os números entram na estrutura da 032, com a origem da conta. O que ela digitou à mão não é apagado. O histórico fica salvo no computador, porque a Meta guarda só parte dele.
  - Desconectar apaga o token e mantém o histórico.
- **Interface:** protótipo, tela "Instagram", em `docs/prototipo/fonte/`, com a situação da conexão junto do título. No celular também.

### Feature 038 - Parar agente e excluir trabalho

- **Problema:** depois de pedir um trabalho, ela não consegue parar o agente nem tirar da lista um pedido errado ou repetido.
- **Resultado esperado:** no Estúdio, um trabalho na fila ou em andamento tem "Parar", e o agente para em poucos segundos. O trabalho fica como "Parado", com "Tentar de novo" e "Excluir". Todo trabalho que não está em andamento pode ser excluído, com confirmação, e some da lista, do projeto, dos contadores e do que os outros agentes recebem.
- **Fora de escopo:** pausar e continuar do mesmo ponto; recuperar trabalho excluído; excluir vários de uma vez.
- **Depende de:** 011, 037, 039, 041, 042, 019.
- **Decisões tomadas:**
  - Parar encerra de verdade o Claude no computador, com tudo o que ele abriu, para não gastar limite à toa. O que já estava pronto pela metade é descartado, e as rodadas anteriores ficam.
  - Resultado que chega depois de parar ou excluir é ignorado.
  - Parar não chama o próximo agente nem é tratado como falha nos avisos.
  - Trabalho em andamento precisa ser parado antes de excluir. A tela oferece "Parar e excluir" em um passo só.
  - O PDF de uma entrega aprovada continua em Arquivos, porque já faz parte do projeto. A confirmação avisa isso. O servidor não recria o PDF nem quebra por causa do trabalho excluído.
  - Excluir um trabalho não apaga os que nasceram dele.
- **Como conferir:** além dos testes, parar um agente real com o `ligar.mjs` e ver que nenhum processo do Claude daquele trabalho ficou aberto. No Windows também.
- **Interface:** sem protótipo. Ações discretas na tela do trabalho e na lista. No celular também.
