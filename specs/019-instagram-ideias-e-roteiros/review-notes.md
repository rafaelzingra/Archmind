# Review notes: 019 - Instagram: ideias e roteiros

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: FAIL · etapa: solutions-plan-tasks · commit: fd32233

1. solutions.md (Contrato de API, "Estúdio" e "Segurança"): `/api/estudio/**` não é rota do titular. `GET /api/estudio/trabalhos/{id}` devolve `resultado` e `comentario`; `GET /api/estudio` devolve `titulo` (inclui o assunto). A equipe leria as ideias e o motivo, com números do Instagram. → Para trabalho do agente `instagram`, só o titular vê `resultado`, `comentario` e assunto; para a equipe, `resultado: null` e título genérico. Teste de equipe lendo lista e detalhe; ajustar o aviso de `Trabalho.tsx` para quem não é titular.
2. solutions.md (`POST /api/instagram/sugestoes`) e tasks.md (T001/T002): "um pedido em andamento por vez" só é conferido antes de inserir; dois pedidos simultâneos criam dois trabalhos. → Tornar atômico (índice único parcial na migration ou trava na transação) e testar dois pedidos simultâneos.

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM):

1. Aceito. Para trabalho do agente `instagram`, só o titular vê `resultado`, `comentario`, `decisoes` e assunto no Estúdio; a equipe recebe `resultado`/`comentario` nulos e título genérico. Aviso de `Trabalho.tsx` ajustado, teste de equipe incluído, nova Q8 no Grill (decidido no modo autônomo, revisar).
2. Aceito. Índice único parcial `trabalho_instagram_aberto` (escritório, agente `instagram`, estados ANDANDO/PRONTO/DEVOLVIDO) com 409 `sugestao_em_andamento` na violação; `tentar` responde 409 `use_instagram` para esse agente. Teste de dois pedidos simultâneos incluído.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: ae390d0

Os dois achados da rodada 1 foram resolvidos (leitura pela equipe no Estúdio e pedido simultâneo com índice único parcial). Sem achado novo.

## 2026-12-30 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 842b53e

1. InstagramController.sugestao(UUID esc): a consulta pega o trabalho instagram mais novo com estado <> APROVADO; um FALHOU antigo reaparece depois de aprovar o pedido seguinte (contraria US2.2). Corrigir a consulta e testar: falha, novo pedido, aprovar, sugestao nulo no GET.
2. T005 sem registro: anotar no review-notes o pedido inventado com e sem números, trecho das ideias e a conferência do C5.
3. dados-instagram.spec.ts sem casos para textoDoPedido, botaoDePedir e marcadasValidas (FALHOU, PRONTO, ligado=false, número inexistente/duplicado).
4. celular-pronto.png (e conferir andando, falhou, sem-pedido) com a barra inferior fixa sobre as linhas; refazer sem a barra sobreposta.

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 1 (Revisor):

1. Aceito. `sugestao()` agora olha o pedido mais novo do escritório e devolve nulo se ele estiver `APROVADO`; falha antiga não volta. Teste `falhaAntigaNaoVoltaDepoisDeAprovarOPedidoSeguinte` (falha, pedido novo, aprovar, `sugestao` nulo no `GET /api/instagram`).
2. Registro da T005 (`node estudio/testar.mjs`, dados inventados, instruções do agente sem alteração):
   - Pedido 1, com números: "Sugerir roteiros para o Instagram: cozinhas pequenas"; projetos "Apartamento de 60 m² com home office" (cama embutida que esconde a bancada) e "Cozinha integrada de 12 m²" (parede removida, ilha com cooktop); uma semana (1200 visualizações) e uma publicação ("Antes e depois da sala", 900 visualizações); roteiro existente "Tour pela obra"; `proibidos`: "Marina Albuquerque" e "Casa Lagoa Azul". Saída (39 s): "Cozinha de 12 m²: a parede saiu e a ilha uniu cozinha e sala" (Reels de 30 s, cena 0 a 3 s: "Foto da cozinha antes, fechada pela parede. Texto na tela: '12 m² e uma parede no meio'"), "Três decisões que fizeram uma cozinha de 12 m² parecer maior" (carrossel de 6 slides) e "Bastidor: onde colocar a ilha numa cozinha pequena" (Reels de 20 s). O motivo da primeira cita só os números dados (900 e 1200 visualizações).
   - Pedido 2, sem números (mesmos projetos, sem semanas, publicações nem roteiros): saída (29 s) "Quarto de hóspedes que vira home office em 60 m²" (Reels de 30 s), "Cozinha de 12 m²: por que tiramos uma parede e colocamos uma ilha" (carrossel de 6 slides) e "Bastidor: como a gente estuda um ambiente pequeno antes de desenhar".
   - Conferência do C5: nenhum dos dois nomes proibidos nos textos; sem "R$", e-mail nem telefone; ideias específicas (cada uma nasce de um projeto dado, motivo ligado a ele, cenas com tempo ou slide); sem números, nenhum desempenho citado e a `observacao` diz "Não havia nenhum número do Instagram no pedido"; com números, só os dados fornecidos; não repetiu "Tour pela obra".
3. Aceito. Casos de `textoDoPedido`, `botaoDePedir` e `marcadasValidas` em `dados-instagram.spec.ts`.
4. Aceito. Prints refeitos com a barra inferior escondida na captura (a barra fixa aparecia no meio do `fullPage`); conferidos celular pronto, andando, falhou e sem pedido, e os de computador.

## 2026-12-30 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 7001f75

Os 4 achados da rodada 1 foram resolvidos. Sem achado novo.
