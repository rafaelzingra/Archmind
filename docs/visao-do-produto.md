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
4. **Conexões** (017 a 019 e 022): nota fiscal, Instagram e formulário do Google, a partir do computador.

O sistema roda só no computador, com Docker. A publicação na AWS (010) foi cancelada pelo dono em 30/12/2026.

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
| 011 | Base dos agentes | ✅ Concluída | PR #32. Testada com o Claude real em 28/12/2026 |
| 012 | Agente revisor de executivos | ✅ Concluída | PR #32. |
| 013 | Agente de arquitetura | ✅ Concluída | PR #32. |
| 014 | Agente de marcenaria | ♻️ Substituída | PR #32. Passou a fazer parte do agente de design 3D (036) |
| 015 | Agente de projeto executivo | ✅ Concluída | PR #32. |
| 016 | Agente de design 3D | ✅ Concluída | PR #32. |
| 010 | Publicação em produção | ⛔ Cancelada | Decisão do dono em 30/12/2026: o sistema roda só no computador |
| 017 | Emissão de nota fiscal | ⬜ | Precisa de dados fiscais e do município |
| 018 | Instagram: conta e estatísticas | ⬜ | Pedido do dono em 30/12/2026: deixar pronto. O teste com conta real fica para quando ele conectar |
| 019 | Instagram: ideias e roteiros | ⬜ | Pedido do dono em 30/12/2026: fazer sem a conta conectada. Vem antes da 018 |
| 020 | Corrigir cadastros | ⬜ | Ficou fora da 003. O dono liberou em 30/12/2026 |
| 021 | Gerir a equipe | ⬜ | Só faz sentido se houver equipe. O login está desligado (023) |
| 022 | Pedidos do formulário do Google | ⬜ | Precisa do link do formulário e de acesso às respostas |
| 023 | Uso local sem login | ✅ Concluída | PR #30. Pedido direto do dono |
| 024 | Navegação e botão Novo do protótipo | ✅ Concluída | PR #34. |
| 025 | Projeto igual ao protótipo | ✅ Concluída | PR #36. |
| 026 | Agenda igual ao protótipo | ✅ Concluída | PR #40. |
| 027 | Tarefas e planner iguais ao protótipo | ✅ Concluída | PR #41. |
| 028 | Orçamento com valores e Cotações do protótipo | ✅ Concluída | PR #49. |
| 029 | Financeiro igual ao protótipo | ✅ Concluída | PR #51. |
| 030 | Painel igual ao protótipo | ✅ Concluída | PR #54. |
| 031 | Nota fiscal registrada à mão | ✅ Concluída | PR #57. |
| 032 | Instagram com números informados à mão | ✅ Concluída | PR #53. |
| 033 | Conferência final com o protótipo | ✅ Concluída | PR #61. |
| 034 | Agentes dentro do Docker | ⬜ | Débito, adiado pelo dono em 28/12/2026. Até lá, os agentes ligam pelo `Archmind.cmd` |
| 035 | Arrastar o horário na Agenda | ✅ Concluída | PR #66. Pedido direto do dono |
| 036 | Agentes com acesso a todas as entregas | ✅ Concluída | Pedido direto do dono |
| 037 | Sequência dos agentes | ✅ Concluída | Pedido direto do dono |
| 038 | Parar agente e excluir trabalho | ⬜ | Pedido do dono em 29/12/2026 |
| 039 | Entrega aprovada em Arquivos | ✅ Concluída | Pedido direto do dono |
| 040 | 3D navegável do ambiente | ✅ Concluída | Pedido direto do dono |
| 041 | Ambiente atual e propostas | ⬜ | Pedido do dono em 30/12/2026 |
| 042 | Caderno executivo em PDF | ⬜ | Pedido do dono em 30/12/2026 |
| 043 | Cópia semanal do banco | ⬜ | Decisão do dono em 30/12/2026: só quando o uso real começar. Hoje os dados são de teste |

## Próximas features

A ordem dos blocos é a ordem do roadmap. Os campos estão explicados em `metodo/fluxo.md`. O cabeçalho segue sempre o formato "Feature", número de três dígitos, hífen e nome: o modo autônomo lê a fila daqui. Em "Depende de", cite as features pelo número.

### Regras das Features 024 a 033

Pedido do dono em 28/12/2026: o sistema funciona igual ao protótipo, "sem tirar nem por". Estas regras valem para todos os blocos abaixo.

- **Referência:** as imagens em `docs/prototipo/` mostram a aparência. `docs/prototipo/fonte/telas.html` traz os textos e a ordem dos elementos, `docs/prototipo/fonte/estilos.md` diz as medidas, as cores e os ícones de cada estilo, e `docs/prototipo/fonte/comportamento.js` traz o que cada ação faz. Na dúvida, vale a fonte. Nomes, valores e datas nela são exemplos e não entram no sistema.
- **O que o sistema já faz e o protótipo não mostra** (trocar de semana ou de mês, editar, excluir, recusar, avançar etapa) continua existindo, porque dados reais precisam disso. Sai da vista principal: fica dentro do item aberto ou como ação discreta, sem mudar o desenho da tela.
- **O que o protótipo mostra e não entra:** "Júlia, da equipe, está neste projeto agora", porque não há equipe, e o aviso "Protótipo com dados de exemplo".
- **Mensagens:** toda ação que grava mostra o aviso curto no rodapé, com o texto do protótipo.
- **Dados existentes** continuam funcionando. Campo novo é opcional para registro antigo.
- **Estúdio:** a tela, o item de menu com contador, a aba "Agentes" do projeto e os avisos de agentes já estão na `develop` (Features 011 a 016). Mantenha tudo isso ao refazer menu, projeto e painel. A única mudança permitida é a posição no menu.
- **Reaproveitar:** `Janela.tsx` (janela com Esc, clique fora e foco) e `Recado.tsx` (aviso curto no rodapé) já existem. Não crie outros.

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

## Depois

Uma linha por feature. O bloco completo é escrito quando ela se aproximar.

| Feature | Resultado esperado | Depende de |
|---|---|---|
| 022 Pedidos do formulário do Google | O pedido feito no formulário que o escritório já usa aparece sozinho em Cotações, sem duplicar | 007 |
| 021 Gerir a equipe | Tirar o acesso de alguém, trocar o papel e recuperar a senha **(suposição)** | 002 |
| 017 Emissão de nota fiscal | Emitir a nota de serviço a partir de uma parcela recebida e guardar o PDF e o XML | 008, 031 |
| 034 Agentes dentro do Docker | Os agentes do Estúdio funcionam sem o `Archmind.cmd` aberto: ela só abre o Archmind no navegador | 011 |
| 043 Cópia semanal do banco | Uma vez por semana, o computador copia sozinho o banco e os arquivos dos projetos, avisa se falhar e sabe restaurar. Os arquivos entram porque ficam fora do banco **(suposição)** | 004 |

## Limites externos conhecidos

Conferidos em 28/12/2026, e o uso sem publicar em 30/12/2026. Rever antes de escrever a spec de cada feature.

- **Instagram (018):** as estatísticas só existem para conta profissional. Parte delas não aparece com menos de 100 seguidores, e as da conta ficam guardadas por até 90 dias, então o histórico precisa ser salvo no Archmind. Atender só contas próprias ou administradas, adicionadas ao aplicativo, usa o acesso padrão; atender contas de terceiros exige acesso avançado, com revisão do aplicativo e verificação da empresa pela Meta. [Documentação](https://developers.facebook.com/documentation/instagram-platform/insights.md)
  - **Sem publicar:** o token da própria conta é gerado no painel de aplicativos da Meta e vale 60 dias, então não depende de site na internet. Os números só são buscados com o Archmind ligado. [Documentação](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started)
- **Nota fiscal (017):** para empresas do Simples Nacional, a emissão no padrão nacional é obrigatória desde 01/09/2026, segundo a [Omie](https://www.omie.com.br/blog/nfse-padrao-nacional-simples-nacional-prazos-2026/). Falta confirmar com o contador o regime do escritório, a regra do município e qual certificado digital é preciso.
  - **Sem publicar:** no padrão nacional, o próprio Archmind envia o pedido e recebe a nota na mesma resposta, então não depende de site na internet. [Manual da API](https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/documentacao-atual/manual-contribuintes-emissor-publico-api-sistema-nacional-nfs-e-v1-2-out2025.pdf/@@download/file)
- **Agentes dentro do Docker (034):** a ponte (`estudio/ligar.mjs`) vira um serviço do `docker-compose.yml`, com o Claude Code instalado na imagem e acesso só ao servidor.
  - **Credencial:** um token de `claude setup-token`, que vale um ano e usa o limite do plano, ou uma chave de API, cobrada à parte. Fica no `.env` do computador, nunca no repositório nem na tela. [Documentação](https://code.claude.com/docs/en/authentication)
  - **Cada pessoa com a sua:** os [termos da Anthropic](https://www.anthropic.com/legal/consumer-terms) não permitem dividir a conta nem a credencial. O token do dono serve para o uso dele. Para a arquiteta usar, precisa ser o token do plano dela ou uma chave de API da Console, criada para o escritório.
  - **Limite:** com o token, os agentes gastam o mesmo limite do plano que o modo autônomo e as conversas do dono.
  - **Cuidados:** os agentes não podem ler o token, e os arquivos do cliente só existem durante o trabalho.

## Perguntas em aberto

1. Qual é o link do formulário de cotação do Google, e em qual conta ficam as respostas? Só é preciso para a Feature 022.
2. Quantas pessoas usam o sistema além da arquiteta, e alguma não pode ver o financeiro?
3. Quais programas de desenho ela usa e em que formato entrega?
4. O escritório tem CNPJ? Em qual regime e município?
5. A conta do Instagram é profissional?
6. O sistema é só para ela ou será vendido a outros escritórios? Em 30/12/2026 o dono disse que pode virar produto um dia. Por enquanto, é só para ela.
