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
| Equipe do escritório **(suposição)** | Projetos, agenda e tarefas. Não vê financeiro, notas fiscais nem Instagram |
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

A arquiteta viu e aprovou o [protótipo navegável](https://claude.ai/artifact/M38kVJyNLTgPFuaMWBh3B8), que é a referência das telas. Os dados nele são exemplos.

São três fases. Cada uma já é útil sem a seguinte:

1. **Escritório em ordem** (001 a 009): a gestão do dia a dia. É a primeira entrega.
2. **Estúdio de agentes** (011 a 016): o desenvolvimento de projetos com IA.
3. **Publicação e conexões** (010 e 017 a 019): o sistema na internet, nota fiscal e Instagram.

A publicação na AWS (010) fica para mais tarde, por decisão do dono em 28/12/2026. Até lá, o sistema roda no computador, com Docker.

## Status das features

Única fonte de status. Legenda: ⬜ Planejada · 🚧 Em andamento · ✅ Concluída · ⛔ Cancelada · ♻️ Substituída. Feature sem linha está planejada.

| Feature | Nome | Status | Observação |
|---|---|---|---|
| 001 | Base do projeto | ✅ Concluída | PR #4. |
| 002 | Acesso ao escritório | ⬜ | |
| 003 | Clientes e projetos | ⬜ | |
| 004 | Arquivos do projeto em tempo real | ⬜ | |
| 005 | Agenda de reuniões e prazos | ⬜ | |
| 006 | Tarefas e planner | ⬜ | |
| 007 | Cotações, orçamentos e avisos | ⬜ | Precisa do link do formulário do Google e de acesso às respostas |
| 008 | Contas a pagar e a receber | ⬜ | |
| 009 | Painel do escritório | ⬜ | |
| 011 | Base dos agentes | ⬜ | Precisa de limite de gasto com IA |
| 012 | Agente revisor de executivos | ⬜ | Precisa de pranchas de exemplo |
| 013 | Agente de arquitetura | ⬜ | |
| 014 | Agente de marcenaria | ⬜ | |
| 015 | Agente de projeto executivo | ⬜ | |
| 016 | Agente de design 3D | ⬜ | |
| 010 | Publicação em produção | ⬜ | Adiada pelo dono. Precisa de aprovação do custo |
| 017 | Emissão de nota fiscal | ⬜ | Precisa de dados fiscais e do município |
| 018 | Instagram: conta e estatísticas | ⬜ | Precisa de conta profissional |
| 019 | Instagram: ideias e roteiros | ⬜ | |

## Próximas features

A ordem dos blocos é a ordem do roadmap. Os campos estão explicados em `metodo/fluxo.md`. O cabeçalho segue sempre o formato "Feature", número de três dígitos, hífen e nome: o modo autônomo lê a fila daqui. Em "Depende de", cite as features pelo número.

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
- **Resultado esperado:** quem pede cotação preenche o formulário do Google que o escritório já usa. O pedido aparece sozinho no Archmind em poucos minutos, sem duplicar, e a arquiteta é avisada. Cada pedido tem um prazo para o orçamento, e ela é avisada antes de vencer. Ela acompanha o pedido até o aceite, que cria o projeto.
- **Fora de escopo:** formulário público próprio; leitura automática de WhatsApp, e-mail ou direct; assinatura eletrônica; cálculo automático do preço.
- **Depende de:** 003, 005.
- **Decisões tomadas:** aviso ao receber solicitação e quando precisa enviar o orçamento. Os pedidos chegam hoje por um formulário do Google. O Archmind busca as respostas de tempos em tempos, o que funciona sem publicar o sistema na internet (suposição). Avisos no sistema e por e-mail, com registro manual do que chegar por outros canais (suposição).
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

## Depois

Uma linha por feature. O bloco completo é escrito quando ela se aproximar.

| Feature | Resultado esperado | Depende de |
|---|---|---|
| 011 Base dos agentes | Pedir um trabalho a um agente dentro do projeto, acompanhar, aprovar ou devolver com comentário, com histórico e limite de gasto | 004 |
| 012 Agente revisor de executivos | Enviar pranchas em PDF e receber apontamentos localizados: cota ausente, divergência entre pranchas, item sem especificação | 011 |
| 013 Agente de arquitetura | Transformar o briefing em programa de necessidades, setorização e alternativas de partido | 011 |
| 014 Agente de marcenaria | Gerar, de um móvel descrito ou desenhado, a lista de peças, ferragens e plano de corte para conferência | 011 |
| 015 Agente de projeto executivo | Montar lista de pranchas, memorial descritivo, quadros de esquadrias e de acabamentos | 011, 013 |
| 016 Agente de design 3D | Gerar estudos de volume e imagens conceituais a partir de planta e referências | 011 |
| 010 Publicação em produção | Usar o sistema pela internet, com backup diário e alerta de custo | 009 |
| 017 Emissão de nota fiscal | Emitir a nota de serviço a partir de uma parcela recebida e guardar o PDF e o XML | 008, 010 |
| 018 Instagram: conta e estatísticas | Conectar a conta e ver alcance, seguidores e desempenho das publicações | 010 |
| 019 Instagram: ideias e roteiros | Receber sugestões de pauta e roteiros baseados nos números e nos projetos, para aprovar | 011, 018 |

O revisor de executivos vem antes dos outros agentes porque trabalha sobre pranchas que já existem, é fácil de conferir e mostra cedo se a IA ajuda de verdade.

## Limites externos conhecidos

Conferidos em 28/12/2026. Rever antes de escrever a spec de cada feature.

- **Instagram (018):** as estatísticas só existem para conta profissional. Parte delas não aparece com menos de 100 seguidores, e as da conta ficam guardadas por até 90 dias, então o histórico precisa ser salvo no Archmind. Atender só contas próprias ou administradas, adicionadas ao aplicativo, usa o acesso padrão; atender contas de terceiros exige acesso avançado da Meta. [Documentação](https://developers.facebook.com/documentation/instagram-platform/insights.md)
- **Nota fiscal (017):** para empresas do Simples Nacional, a emissão no padrão nacional é obrigatória desde 01/09/2026, segundo a [Omie](https://www.omie.com.br/blog/nfse-padrao-nacional-simples-nacional-prazos-2026/). Falta confirmar com o contador o regime do escritório, a regra do município e se é preciso certificado digital.

## Perguntas em aberto

1. Qual é o link do formulário de cotação do Google, e em qual conta ficam as respostas?
2. Quantas pessoas usam o sistema além da arquiteta, e alguma não pode ver o financeiro?
3. Quais programas de desenho ela usa e em que formato entrega?
4. O escritório tem CNPJ? Em qual regime e município?
5. A conta do Instagram é profissional?
6. O sistema é só para ela ou será vendido a outros escritórios?
