# Solutions: 007 - Cotações, orçamentos e avisos

## Decisão

Mesmo desenho das anteriores: Spring JDBC, sessão por cookie, escritório da sessão. Sem dependência nova e sem serviço novo: avisos são calculados na consulta, e a atualização "na hora" é consulta periódica (padrão da 004). Enquadra-se em `docs/arquitetura.md`; não precisa de ADR.

## Dados

Migration `V6__cotacoes.sql` (ou o próximo número livre):

- `cotacao(id uuid pk, escritorio_id fk, titulo, descricao null, solicitante_nome, solicitante_email null, solicitante_telefone null, area_m2 numeric(10,2) null check > 0, inicio_desejado null, contato_preferido null, canal, id_externo null, situacao, prazo_orcamento date null, criado_em, enviado_em null, aceito_em null, projeto_id fk null)`.
- `canal` com check em `FORMULARIO, WHATSAPP, EMAIL, INSTAGRAM, TELEFONE, INDICACAO, OUTRO`. `situacao` com check em `NOVO, A_ENVIAR, AGUARDANDO, ACEITO, RECUSADO`, padrão `NOVO`.
- Índice único parcial em `(escritorio_id, id_externo) where id_externo is not null`; índice em `(escritorio_id, situacao)`.

## Contrato de API

`/api/cotacoes/**` exige `TITULAR` (403 para equipe), na lista central de rotas do titular da `SegurancaConfig`; 401 sem sessão. `/api/avisos` exige só sessão. Erros no formato da 002 (`{"erro":...}`; 400 com `campos`). `{id}` não-UUID, inexistente ou de outro escritório: 404 `cotacao_nao_encontrada`.

| Método e caminho | Corpo e resposta |
|---|---|
| `GET /api/cotacoes` | 200 `[Cotacao]`, mais novas primeiro |
| `POST /api/cotacoes` | `{solicitante:{nome,email?,telefone?},titulo,descricao?,areaM2?,inicioDesejado?,contatoPreferido?,canal,idExterno?}` → 201 `Cotacao` (situação `NOVO`); 400 se inválido; 409 `pedido_duplicado` se `idExterno` já existir no escritório |
| `GET /api/cotacoes/{id}` | 200 `Cotacao`; 404 |
| `PUT /api/cotacoes/{id}/prazo` | `{dia}` → 200 `Cotacao`; vale em `NOVO` (vai a `A_ENVIAR`) e em `A_ENVIAR` (redefine); 400 se `dia` mal formado ou anterior a hoje; 409 `situacao_invalida` nas demais |
| `POST /api/cotacoes/{id}/enviado` | sem corpo → 200 `Cotacao` (`AGUARDANDO`, grava `enviadoEm`); 409 `situacao_invalida` se não estava em `A_ENVIAR` |
| `POST /api/cotacoes/{id}/recusar` | sem corpo → 200 `Cotacao` (`RECUSADO`); 409 `situacao_invalida` se já `ACEITO` ou `RECUSADO` |
| `POST /api/cotacoes/{id}/aceitar` | `{prazo,areaM2?}` → 201 `{cotacao:Cotacao,projeto:Projeto}` (`Projeto` da 003); 400 com `campos.prazo` ou `campos.areaM2` (sem área no corpo nem no pedido); 409 `situacao_invalida` se não estava em `AGUARDANDO` |
| `GET /api/avisos` | 200 `[Aviso]`; vazio para equipe |

`Cotacao` = `{id,titulo,descricao,solicitante:{nome,email,telefone},areaM2,inicioDesejado,contatoPreferido,canal,idExterno,situacao,prazoOrcamento,criadoEm,enviadoEm,aceitoEm,projetoId}` (campos opcionais como `null`; `criadoEm` em instante ISO, datas em `AAAA-MM-DD`).

`Aviso` = `{tipo,cotacaoId,solicitante,dia|null,quando}`. `tipo`: `NOVA_SOLICITACAO` (situação `NOVO`; `quando` = `criadoEm`), `ORCAMENTO_A_VENCER` (`A_ENVIAR` com prazo hoje ou amanhã), `ORCAMENTO_ATRASADO` (`A_ENVIAR` com prazo antes de hoje); `dia` é o prazo nos dois últimos. Ordem: atrasados, a vencer, novas (mais recentes primeiro).

`GET /api/agenda` (005) ganha o campo aditivo `orcamentos:[{cotacaoId,solicitante,dia}]`: pedidos `A_ENVIAR` com `prazoOrcamento` no intervalo; vazio para equipe. O resto do contrato da 005 não muda.

## Regras de implementação

- **Escritório e papel:** toda consulta e todo `update` leva `escritorio_id` da sessão; texto gravado e devolvido como dado.
- **Mudança de situação (R2):** `update cotacao set situacao = :nova ... where id = :id and escritorio_id = :esc and situacao = :anterior`; 0 linhas com pedido existente = 409 `situacao_invalida`. A tela, ao receber 409, recarrega e mostra "Este pedido mudou. Atualize a tela".
- **Aceite (R3):** numa transação, cria cliente e projeto com as mesmas regras e validações da 003 (extrair para um serviço compartilhado em `com.archmind.projetos`, sem mudar o contrato dela), muda a situação com a checagem acima e grava `projeto_id`. Nome do projeto = `titulo`.
- **Hoje:** `LocalDate.now(clock.withZone(ZoneId.of("America/Sao_Paulo")))`, em constante única da feature; o bean `Clock` (UTC) não muda. Vale para a validação do prazo, para "a vencer" e "atrasado" e para "Sem resposta há N dias". Critério: com o relógio fixo em 2026-12-29T01:30Z, hoje é 2026-12-28.
- **Validação:** nome e título até 120 após `trim`; descrição até 2000; início desejado e contato preferido até 60; `idExterno` até 200; e-mail até 254 com formato básico; telefone até 30; `areaM2` > 0 com até 2 casas; `canal` um dos códigos.

## Componentes

- **backend/**: pacote `com.archmind.cotacoes` (controller, repositório `JdbcTemplate`); `AgendaController` ganha `orcamentos`; `SegurancaConfig` ganha `/api/cotacoes/**` na lista do titular.
- **frontend/**: tela `Cotacoes` em `/cotacoes` e `/cotacoes/:id` (sai do laço "Em breve" de `AREAS` em `App.tsx`, como a Agenda, e por isso perde a guarda de `Area.tsx`: a tela envolve a rota com `podeAbrir(area, papel)` de `areas.ts` e mostra "Você não tem acesso a esta área" para a equipe, nas duas rotas): à esquerda os grupos "Pedidos novos", "Orçamento a enviar", "Aguardando o cliente", "Aceitos" (e "Recusados" recolhido) com contagem; à direita o detalhe com as ações da situação. "Novo" abre o formulário. Consulta `GET /api/cotacoes` a cada 15 s, parada com `document.hidden`, retomada em `visibilitychange`, ignorando resposta antiga e falha isolada. Sino no `Layout`, só para o titular, com contagem e painel de `GET /api/avisos` (mesma consulta de 15 s); cada aviso leva a `/cotacoes/:id`. Na `Agenda`, cartão "Orçamento" que leva a `/cotacoes/:id`. Rótulos de canal e situação em português num único arquivo da tela.

## Testes

- **Servidor (JUnit + Testcontainers, na base da 005, relógio fixo):** o `RelogioTeste` atual não fixa instante absoluto e seu `withZone` devolve o próprio relógio (UTC), então não serve para o teste de meia-noite UTC. A T001 o ajusta (método para fixar um `Instant` e `withZone` que devolve relógio no fuso pedido, mantendo o comportamento atual para os testes anteriores) ou cria um relógio de teste próprio da feature; criar com e sem opcionais, `idExterno` repetido dá 409 e em outro escritório é aceito (C1); caminho completo prazo, enviado, aceite criando cliente e projeto `BRIEFING`, recusar, 409 em situação errada, prazo no passado, aceite sem área, falha no projeto não grava cliente nem muda situação (C2); avisos de novo, a vencer (hoje e amanhã), atrasado e o sumiço após tratar, ordem, `orcamentos` na agenda (C3); 401, 403 para equipe (avisos vazios), dois escritórios sem vazamento em lista, abrir, agir, avisos e agenda, `{id}` não-UUID (C4); limites de tamanho e canal inválido.
- **Tela (Playwright, `page.route`):** vazio e com grupos, novo pedido com erro de campo e duplicado, definir prazo, enviado, aceitar abrindo o projeto, recusar, 409 com mensagem, atualização periódica simulada com relógio da página, sino e painel, link de aviso, equipe sem Cotações nem sino, computador e celular (C1 a C4). Os prints de `screenshots/` saem de script temporário, apagado depois.

## Detalhes fixados na implementação

- Chaves de `campos` do `POST /api/cotacoes`: `solicitanteNome`, `solicitanteEmail`, `solicitanteTelefone`, `titulo`, `descricao`, `areaM2`, `inicioDesejado`, `contatoPreferido`, `canal`, `idExterno`. No prazo: `dia`. No aceite: `prazo`, `areaM2`.
- `Aviso.quando`: `criadoEm` (instante ISO) em `NOVA_SOLICITACAO`; o próprio `dia` nos avisos de orçamento. `solicitante` é o nome.
- A criação de projeto e cliente fica em `ProjetoServico` (`com.archmind.projetos`), usado por `POST /api/projetos` e pelo aceite; o contrato da 003 não mudou. O "hoje" fica em `com.archmind.cotacoes.Hoje`.
- Frontend: rótulos, tipos e datas de Cotações ficam em `paginas/pedidos.ts` (não `cotacoes.ts`, que colide com `Cotacoes.tsx` em sistemas sem distinção de maiúsculas); o sino fica em `paginas/Avisos.tsx` e avisa a tela por um evento da janela quando algo muda.
