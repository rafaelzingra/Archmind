# Solutions: 032 - Instagram com números informados à mão

## Decisão

Backend e frontend: uma migration, um controller novo (`instagram`) e uma tela nova. Enquadra-se em `docs/arquitetura.md`; não precisa de ADR. Alternativas descartadas no [Grill](grill.md) (Q1, Q5).

## Contrato de API

Todos exigem o titular (equipe: 403) e filtram por escritório. Erros de campo: 400 com `campos.<chave>`. Publicação inexistente ou de outro escritório: 404 `publicacao_nao_encontrada`; roteiro: 404 `roteiro_nao_encontrado` (a tela mostra "Item não encontrado" nos dois).

- `GET /api/instagram`: devolve
  - `semanas`: sempre quatro, da mais antiga à atual, `{ inicio, fim, visualizacoes, seguidores, interacoes, visitasPerfil }` (datas ISO; números ou `null`);
  - `conta`: `{ seguidores, seguidoresDiferenca, visualizacoes, interacoes, visitasPerfil }`, calculada como na R2 da spec (`null` se nunca informado; `seguidoresDiferenca` `null` sem duas semanas);
  - `publicacoes`: até três, `{ id, titulo, formato, publicadaEm, visualizacoes }`, por visualizações decrescentes;
  - `roteiros`: `{ id, titulo, formato, cenas: [{ quando, texto }], tarefaId }` do mais novo ao mais antigo (`tarefaId` `null` se não há tarefa);
  - `vazio`: `true` se não há semana, publicação nem roteiro.
- `PUT /api/instagram/semanas/{inicio}`: `inicio` é a segunda-feira (ISO) de uma das quatro semanas mostradas, senão 400 `campos.inicio` = "Escolha uma das últimas quatro semanas". Corpo `{ visualizacoes, seguidores, interacoes, visitasPerfil }`, cada um inteiro de 0 a 999999999 ou `null`; fora da faixa: `campos.<chave>` = "Informe um número inteiro de 0 a 999.999.999"; todos nulos: 400 `campos.visualizacoes` = "Informe ao menos um número". Grava ou substitui a linha da semana (`MANUAL`). Resposta: a semana.
- `POST /api/instagram/publicacoes`: `{ titulo, formato, publicadaEm, visualizacoes }`; `formato` em `VIDEO`, `CARROSSEL`, `FOTO`; data válida e não futura; visualizações 0 a 999999999; título 1 a 120. 201 com a publicação.
- `DELETE /api/instagram/publicacoes/{id}`: 204.
- `POST /api/instagram/roteiros`: `{ titulo, formato, cenas: [{ quando, texto }] }`; limites da R4 e de 1 a 12 cenas, `quando` e `texto` não vazios. 201 com o roteiro.
- `DELETE /api/instagram/roteiros/{id}`: 204; apaga as cenas junto; a tarefa criada fica.
- `POST /api/instagram/roteiros/{id}/tarefa`: sem corpo. Em uma transação, trava a linha do roteiro; se `tarefaId` é nulo, cria a tarefa "Gravar: <título>" (sem projeto, `dia` = próxima sexta, R5) e grava o vínculo; devolve 201 com `{ roteiro, tarefa }`. Se já há tarefa, 200 com os mesmos dados, sem criar outra.

## Dados

Uma migration, no próximo número livre depois de trazer a `develop` (K3 do Grill). Todas com `escritorio_id` e `fonte text not null default 'MANUAL' check (fonte in ('MANUAL','API'))` (R6):

- `instagram_semana`: `id`, `escritorio_id`, `inicio date`, `visualizacoes`, `seguidores`, `interacoes`, `visitas_perfil` (`bigint` nulos, `check (>= 0 and <= 999999999)`, ao menos um não nulo), `unique (escritorio_id, inicio)`, `check (extract(isodow from inicio) = 1)`.
- `instagram_publicacao`: `id`, `escritorio_id`, `titulo`, `formato` (check dos três), `publicada_em date`, `visualizacoes`, `criado_em`.
- `instagram_roteiro`: `id`, `escritorio_id`, `titulo`, `formato`, `tarefa_id uuid` nulo com `references tarefa(id) on delete set null`, `criado_em`.
- `instagram_cena`: `roteiro_id` (`on delete cascade`), `ordem`, `quando`, `texto`; chave (`roteiro_id`, `ordem`).

## Segurança

Rotas só para o titular: `/api/instagram/**` entra em `.hasRole("TITULAR")` na `SegurancaConfig`, inclusive `POST .../tarefa`. Consultas filtram por `escritorio_id` da sessão, nunca de campo enviado. A tarefa criada vai para o escritório da sessão. Textos são renderizados como texto.

## Componentes

- **`dadosInstagram.ts` (não `instagram.ts`, que colide com `Instagram.tsx` em sistemas de arquivos sem distinção de maiúsculas) (novo, regras puras):** rótulo da semana ("14 a 20 dez", "28 dez a 3 jan"), altura da barra, texto da diferença de seguidores, rótulo do formato e da data da publicação.
- **`Instagram.tsx` (novo):** tela com cabeçalho, barras, painel Conta, "O que mais funcionou", "Roteiros" com cenas abertas na tela, estado vazio explicativo e os três botões de informar; substitui o espaço reservado da rota `/instagram`.
- **`JanelaInstagram.tsx` (novo, usa `Janela`):** três formulários curtos (semana, publicação, roteiro com cenas repetíveis); "Salvo" da 024; confirmação de apagar.
- **`estilo.css`:** barras, painéis e celular em coluna única.

## Backend

`InstagramController` (pacote novo `instagram`), com `JdbcTemplate` e `Clock` injetado; "hoje" e a próxima sexta vêm de `Hoje.de(clock)` (America/Sao_Paulo), não de UTC. O insert de tarefa de `TarefaController.criar` não é reaproveitável: o `InstagramController` repete o insert em `tarefa` dentro de `TransactionTemplate`, com `select ... for update` no roteiro filtrado por `escritorio_id`, antes de checar `tarefa_id` e gravar o vínculo.

## Testes

- **Backend (`InstagramTest`):** `GET` vazio e com dados (soma, diferença de seguidores, top três, ordem); `PUT` semana (feliz, upsert, fora das quatro, segunda inválida, negativo, acima do limite, todos nulos); publicação (feliz, formato, data futura); roteiro (feliz, 0 e 13 cenas); `tarefa` (cria uma vez, repete sem duplicar, sexta caindo na seguinte, apagar a tarefa solta o vínculo); apagar roteiro mantém a tarefa; 403 para a equipe em todas as rotas (inclusive `POST .../tarefa`) e 404 para outro escritório em todas as rotas com id; virada de dia perto da meia-noite (23:30 em São Paulo já é o dia seguinte em UTC) para a semana atual e a próxima sexta.
- **Unidade (Playwright, sem navegador):** `dadosInstagram.ts` (não `instagram.ts`, que colide com `Instagram.tsx` em sistemas de arquivos sem distinção de maiúsculas).
- **Tela (Playwright, `page.route`, relógio fixo):** C1 a C7 no computador e no celular; prints em `screenshots/` por script temporário apagado depois, comparados com o protótipo.
