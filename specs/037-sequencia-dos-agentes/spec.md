# Spec: 037 - Sequência dos agentes

**Data:** 2026-12-29 · **Origem:** Feature 037 da visão do produto, pedido direto do dono

## Contexto e limites

Depois de aprovar uma entrega, a arquiteta precisa voltar ao Estúdio, escolher o próximo agente e escrever outro pedido. O dono quer que a aprovação já faça isso.

**Fora de escopo:** chamar a Revisão de executivos, que confere pranchas em PDF feitas por ela; refazer o trabalho seguinte quando o anterior é devolvido; mudar a etapa do projeto.

## Regras

- **R1:** aprovar a Arquitetura põe na fila um trabalho do Design 3D, no mesmo projeto. Aprovar o Design 3D põe um do Projeto executivo. A sequência acaba aí.
- **R2:** nada começa sozinho sem a aprovação dela.
- **R3:** ela continua podendo pedir qualquer agente a qualquer hora. O agente recebe também as entregas ainda não aprovadas (036).
- **R4:** se ela já chamou o próximo agente no projeto depois do trabalho que está aprovando, o padrão é não repetir.
- **R5:** na conferência, uma caixa marcada diz o que vai começar. Desmarcada, só aprova. No caso da R4, ela vem desmarcada e diz por quê.
- **R6:** o comentário escrito ao aprovar vai para o próximo agente ("siga a alternativa B"). Sem ele, o agente segue a alternativa recomendada.
- **R7:** a aprovação e o novo pedido são gravados juntos, e dois cliques não criam dois trabalhos.

## Solução

- `GET /api/estudio/trabalhos/{id}` traz `proximo: { agente, jaPedido }` enquanto o trabalho espera a conferência e tem um próximo.
- `POST /api/estudio/trabalhos/{id}/aprovar` aceita `{ seguir, comentario }`, os dois opcionais. Sem `seguir`, vale o padrão da R4. A resposta traz `comecou`, com o agente chamado ou nulo.
- A sequência fica em `Agente.proximo()`. A coluna `instrucoes` guarda o que o sistema diz ao agente (entrega de base e comentário), para o título na tela ficar curto.

## Telas

`screenshots/computador-aprovar.png` e `screenshots/celular-aprovar.png`.
