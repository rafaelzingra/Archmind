# Visão do produto: Archmind

> Itens marcados com **(suposição)** foram propostos pelo agente e esperam a confirmação do dono.

## Objetivo

Um sistema único para um escritório de arquitetura cuidar da gestão (agenda, cotações, projetos, financeiro, Instagram) e desenvolver projetos com a ajuda de agentes de IA especializados.

Hoje essas informações ficam espalhadas, e a arquiteta depende da memória para responder a uma cotação ou cumprir um prazo.

Deu certo se, em um mês de uso **(suposição)**:

- nenhuma solicitação de cotação ficou sem resposta e nenhum orçamento atrasou por esquecimento;
- todo projeto ativo está no sistema, com arquivos, prazos e parcelas;
- ela abre o painel para começar o dia, em vez de consultar vários aplicativos.

## Princípios

- **O que pede ação vem primeiro.** O painel mostra o que decidir hoje, e só depois os números.
- **O agente propõe, a arquiteta decide.** Nada feito por agente é enviado, publicado ou tratado como final sem a aprovação dela. A responsabilidade técnica é sempre dela.
- **O projeto é o centro.** Arquivo, prazo, tarefa, parcela e trabalho de agente se ligam a um projeto.
- **Entrada manual antes de integração.** Cada área funciona sozinha antes de depender de um serviço externo.
- **Funciona bem no celular**, para consultar em reunião e em obra.

## Quem usa e o que cada um vê

| Pessoa | Vê e altera |
|---|---|
| Arquiteta (titular) | Tudo do próprio escritório |
| Equipe do escritório | Não há, por decisão do dono em 28/12/2026. O papel existe no código, com o login desligado |
| Quem pede cotação | Só o formulário do Google. Não tem conta |

Nesta fase, o cliente do projeto não acessa o sistema **(suposição)**.

O sistema atende um escritório. Os dados já nascem separados por escritório, para que atender outros no futuro não exija refazer a base **(suposição)**.

## Fora do escopo

Tudo aqui é **(suposição)**:

- Substituir o programa de desenho (AutoCAD, Revit, SketchUp). Os agentes leem e produzem documentos de apoio, e o desenho final continua no programa dela.
- Emitir RRT ou aprovar projeto na prefeitura.
- Contabilidade e cálculo de impostos. O contador continua responsável.
- Mover dinheiro: o sistema registra contas, não paga nem cobra.
- Publicar no Instagram ou responder mensagens de lá.
- Aplicativo de loja (App Store e Google Play). É um site que funciona no celular.

---

# Roadmap

A arquiteta viu e aprovou o [protótipo navegável](https://claude.ai/artifact/M38kVJyNLTgPFuaMWBh3B8), que é a referência das telas (imagens em `docs/prototipo/`). Os dados nele são exemplos.

São quatro fases. Cada uma já é útil sem a seguinte:

1. **Escritório em ordem** (001 a 009): a gestão do dia a dia. É a primeira entrega.
2. **Estúdio de agentes** (011 a 016): o desenvolvimento de projetos com IA.
3. **Igual ao protótipo** (024 a 033): o funcionamento de cada tela como a arquiteta aprovou. Pode andar junto com a fase 2.
4. **Publicação e conexões** (010 e 017 a 019): o sistema na internet, nota fiscal e Instagram.

A publicação na AWS (010) fica para mais tarde, por decisão do dono em 28/12/2026. Até lá, o sistema roda no computador, com Docker.

## Status das features

Única fonte de status. Legenda: ⬜ Planejada · 🚧 Em andamento · ✅ Concluída · ⛔ Cancelada · ♻️ Substituída. Feature sem linha está planejada.

| Feature | Nome | Status | Observação |
|---|---|---|---|
| 001 | Base do projeto | ✅ Concluída | PR #4. |
| 002 | Acesso ao escritório | ✅ Concluída | PR #11. |
| 003 | Clientes e projetos | ✅ Concluída | PR #13. |
| 004 | Arquivos do projeto em tempo real | ✅ Concluída | PR #17. |
| 005 | Agenda de reuniões e prazos | ✅ Concluída | PR #18. |
| 006 | Tarefas e planner | ✅ Concluída | PR #21. |
| 007 | Cotações, orçamentos e avisos | ✅ Concluída | PR #22. |
| 008 | Contas a pagar e a receber | ✅ Concluída | PR #23. |
| 009 | Painel do escritório | ✅ Concluída | PR #25. |
| 011 | Base dos agentes | 🚧 Em andamento | Pronta, com Claude simulado. Falta o primeiro uso com o Claude real |
| 012 | Agente revisor de executivos | 🚧 Em andamento | Junto com a 011. Falta testar com pranchas reais |
| 013 | Agente de arquitetura | 🚧 Em andamento | Junto com a 011 |
| 014 | Agente de marcenaria | 🚧 Em andamento | Junto com a 011 |
| 015 | Agente de projeto executivo | 🚧 Em andamento | Junto com a 011 |
| 016 | Agente de design 3D | 🚧 Em andamento | Junto com a 011 |
| 010 | Publicação em produção | ⬜ | Adiada pelo dono. Precisa de aprovação do custo |
| 017 | Emissão de nota fiscal | ⬜ | Precisa de dados fiscais e do município |
| 018 | Instagram: conta e estatísticas | ⬜ | Precisa de conta profissional |
| 019 | Instagram: ideias e roteiros | ⬜ | |
| 020 | Corrigir cadastros | ⬜ | Ficou fora da 003. O dono deixou para depois |
| 021 | Gerir a equipe | ⬜ | Só faz sentido se houver equipe. O login está desligado (023) |
| 022 | Pedidos do formulário do Google | ⬜ | Precisa do link do formulário e de acesso às respostas |
| 023 | Uso local sem login | ✅ Concluída | PR #30. Pedido direto do dono |
| 024 | Navegação e botão Novo do protótipo | ⬜ | |
| 025 | Projeto igual ao protótipo | ⬜ | A aba "Agentes" é das Features 011 a 016 |
| 026 | Agenda igual ao protótipo | ⬜ | |
| 027 | Tarefas e planner iguais ao protótipo | ⬜ | |
| 028 | Orçamento com valores e Cotações do protótipo | ⬜ | |
| 029 | Financeiro igual ao protótipo | ⬜ | |
| 030 | Painel igual ao protótipo | ⬜ | O bloco "Agente terminou" é das Features 011 a 016 |
| 031 | Nota fiscal registrada à mão | ⬜ | A emissão automática continua na 017 |
| 032 | Instagram com números informados à mão | ⬜ | A ligação com a conta continua na 018 |
| 033 | Conferência final com o protótipo | ⬜ | |

## Próximas features

A ordem dos blocos é a ordem do roadmap. Os campos estão explicados em `metodo/fluxo.md`. O cabeçalho segue sempre o formato "Feature", número de três dígitos, hífen e nome: o modo autônomo lê a fila daqui. Em "Depende de", cite as features pelo número.

### Regras das Features 024 a 033

Pedido do dono em 28/12/2026: o sistema funciona igual ao protótipo, "sem tirar nem por". Estas regras valem para todos os blocos abaixo.

- **Referência:** as imagens em `docs/prototipo/` mostram a aparência. `docs/prototipo/fonte/telas.html` traz os textos e a ordem dos elementos, e `docs/prototipo/fonte/comportamento.js` traz o que cada ação faz. Na dúvida, vale a fonte. Nomes, valores e datas nela são exemplos e não entram no sistema.
- **O que o sistema já faz e o protótipo não mostra** (trocar de semana ou de mês, editar, excluir, recusar, avançar etapa) continua existindo, porque dados reais precisam disso. Sai da vista principal: fica dentro do item aberto ou como ação discreta, sem mudar o desenho da tela.
- **O que o protótipo mostra e não entra:** "Júlia, da equipe, está neste projeto agora", porque não há equipe, e o aviso "Protótipo com dados de exemplo".
- **Mensagens:** toda ação que grava mostra o aviso curto no rodapé, com o texto do protótipo.
- **Dados existentes** continuam funcionando. Campo novo é opcional para registro antigo.
- **Estúdio:** a tela, o item de menu com contador, a aba "Agentes" do projeto e os avisos de agentes já estão na `develop` (Features 011 a 016). Mantenha tudo isso ao refazer menu, projeto e painel. A única mudança permitida é a posição no menu.
- **Reaproveitar:** `Janela.tsx` (janela com Esc, clique fora e foco) e `Recado.tsx` (aviso curto no rodapé) já existem. Não crie outros.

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
- **Decisões tomadas:** os valores são guardados enquanto ela preenche e ficam em centavos. "Cliente aceitou" cria o projeto com um clique, como no protótipo: nome de quem pediu, tipo e área do pedido, e prazo "Sem prazo definido" até ela informar. Por isso o prazo e a área do projeto passam a ser opcionais. O lembrete vira tarefa para o dia seguinte. O prazo do orçamento é uma data livre com o próximo dia útil sugerido. Recusar continua, como ação discreta.
- **Interface:** protótipo, `cotacoes.png`.

### Feature 029 - Financeiro igual ao protótipo

- **Problema:** a tela tem blocos e botões que ela não viu, e a conta não diz com clareza de quem é.
- **Resultado esperado:** a tela abre no mês atual, com o mês no título, os cinco totais, o seletor "A receber" e "A pagar" e a lista. Cada linha mostra de quem ou para quem, do que se trata com projeto e parcela, vencimento, situação, valor e uma ação: "Registrar recebimento" ou "Marcar como paga". Depois da baixa, ela pode desfazer.
- **Fora de escopo:** nota fiscal (031); cobrança e pagamento pelo sistema.
- **Depende de:** 008, 024.
- **Decisões tomadas:** a conta ganha o campo de quem ou para quem. Conta antiga usa o cliente do projeto ou a descrição. O resumo de vencidas sai da tela, porque os atrasos já aparecem no painel e nos avisos, mas a conta vencida em outro mês continua alcançável pelo aviso. Parcelar e repetir continuam no formulário. A troca de mês fica discreta ao lado do título.
- **Interface:** protótipo, `financeiro.png`.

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

### Feature 032 - Instagram com números informados à mão

- **Problema:** a área Instagram está vazia, e ela não tem onde acompanhar o resultado nem guardar roteiros.
- **Resultado esperado:** a tela mostra as visualizações das últimas quatro semanas em barras, os dados da conta (seguidores, visualizações, interações e visitas ao perfil), o que mais funcionou e os roteiros com cenas, que abrem na tela. "Criar tarefa de gravação" leva o roteiro para as tarefas e depois mostra "Está nas suas tarefas". Ela informa os números da semana, as publicações e os roteiros em formulários curtos.
- **Fora de escopo:** ligar a conta do Instagram (018); roteiro sugerido por agente (019); publicar.
- **Depende de:** 006, 024.
- **Decisões tomadas:** entrada manual antes da integração. Os dados são guardados de um jeito que a 018 possa preencher sozinha depois. Sem números, a tela explica como começar e não mostra exemplos. A tarefa de gravação cai na próxima sexta-feira.
- **Interface:** protótipo, tela "Instagram", em `docs/prototipo/fonte/`.

### Feature 033 - Conferência final com o protótipo

- **Problema:** cada tela foi feita em separado, e pequenas diferenças passam.
- **Resultado esperado:** todas as telas, janelas e ações do protótipo foram percorridas no sistema, no computador e no celular, com dados equivalentes aos do exemplo. Cada diferença foi corrigida ou está listada no PR com o motivo.
- **Fora de escopo:** função que não está no protótipo; telas do Estúdio.
- **Depende de:** 024, 025, 026, 027, 028, 029, 030, 031, 032.
- **Decisões tomadas:** a lista de conferência sai de `docs/prototipo/fonte/comportamento.js`, ação por ação. Os dados de exemplo ficam só nos testes.
- **Interface:** protótipo, todas as telas menos "Estúdio".

## Depois

Uma linha por feature. O bloco completo é escrito quando ela se aproximar.

| Feature | Resultado esperado | Depende de |
|---|---|---|
| 011 Base dos agentes | Pedir um trabalho a um agente dentro do projeto, acompanhar, aprovar ou devolver com comentário, com histórico. Usa a conta do Claude do computador, sem chave de API nem cobrança à parte | 004 |
| 012 Agente revisor de executivos | Enviar pranchas em PDF e receber apontamentos localizados: cota ausente, divergência entre pranchas, item sem especificação | 011 |
| 013 Agente de arquitetura | Transformar o briefing em programa de necessidades, setorização e alternativas de partido | 011 |
| 014 Agente de marcenaria | Gerar, de um móvel descrito ou desenhado, a lista de peças, ferragens e plano de corte para conferência | 011 |
| 015 Agente de projeto executivo | Montar lista de pranchas, memorial descritivo, quadros de esquadrias e de acabamentos | 011, 013 |
| 016 Agente de design 3D | Gerar estudos de volume e a descrição pronta para gerar imagens conceituais, a partir de planta e referências | 011 |
| 010 Publicação em produção | Usar o sistema pela internet, com backup diário e alerta de custo | 009 |
| 022 Pedidos do formulário do Google | O pedido feito no formulário que o escritório já usa aparece sozinho em Cotações, sem duplicar | 007 |
| 020 Corrigir cadastros | Editar e arquivar projetos e clientes, e voltar a etapa de um projeto **(suposição)** | 003 |
| 021 Gerir a equipe | Tirar o acesso de alguém, trocar o papel e recuperar a senha **(suposição)** | 002 |
| 017 Emissão de nota fiscal | Emitir a nota de serviço a partir de uma parcela recebida e guardar o PDF e o XML | 008, 010 |
| 018 Instagram: conta e estatísticas | Conectar a conta e ver alcance, seguidores e desempenho das publicações | 010 |
| 019 Instagram: ideias e roteiros | Receber sugestões de pauta e roteiros baseados nos números e nos projetos, para aprovar | 011, 018 |

As Features 011 a 016 foram feitas juntas, por pedido do dono em 28/12/2026: os cinco agentes, a tela Estúdio, a aba "Agentes" do projeto e os avisos. O agente de conteúdo do Instagram fica para a 019.

## Limites externos conhecidos

Conferidos em 28/12/2026. Rever antes de escrever a spec de cada feature.

- **Instagram (018):** as estatísticas só existem para conta profissional. Parte delas não aparece com menos de 100 seguidores, e as da conta ficam guardadas por até 90 dias, então o histórico precisa ser salvo no Archmind. Atender só contas próprias ou administradas, adicionadas ao aplicativo, usa o acesso padrão; atender contas de terceiros exige acesso avançado da Meta. [Documentação](https://developers.facebook.com/documentation/instagram-platform/insights.md)
- **Nota fiscal (017):** para empresas do Simples Nacional, a emissão no padrão nacional é obrigatória desde 01/09/2026, segundo a [Omie](https://www.omie.com.br/blog/nfse-padrao-nacional-simples-nacional-prazos-2026/). Falta confirmar com o contador o regime do escritório, a regra do município e se é preciso certificado digital.

## Perguntas em aberto

1. Qual é o link do formulário de cotação do Google, e em qual conta ficam as respostas? Só é preciso para a Feature 022.
2. Quantas pessoas usam o sistema além da arquiteta, e alguma não pode ver o financeiro?
3. Quais programas de desenho ela usa e em que formato entrega?
4. O escritório tem CNPJ? Em qual regime e município?
5. A conta do Instagram é profissional?
6. O sistema é só para ela ou será vendido a outros escritórios?
