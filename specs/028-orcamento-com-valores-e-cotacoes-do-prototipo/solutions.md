# Solutions: 028 - Orçamento com valores e Cotações do protótipo

## Decisão

Backend e frontend: uma migration, dois endpoints novos de cotação e extensões pequenas em aceite, envio e projeto. Enquadra-se em `docs/arquitetura.md`; não precisa de ADR. Alternativa descartada: tabela de itens do orçamento (Grill, Q2).

## Contrato de API

Todos exigem o titular (como `/api/cotacoes`) e filtram por escritório. A cotação, em toda resposta, ganha `valores` (`{ levantamento, estudo, anteprojeto, executivo }`, centavos inteiros ou `null` se nunca informado) e `totalCentavos` (soma, ou `null` sem valores).

- `PUT /api/cotacoes/{id}/valores` (novo): corpo com as quatro chaves acima, inteiros de 0 a 9999999999 ou `null` (vale zero). Só em `NOVO` e `A_ENVIAR`; outra situação: 409 `situacao_invalida`. Valor fora da faixa ou não inteiro: 400 com `campos.<etapa>` = "Informe um valor entre R$ 0,00 e R$ 99.999.999,99". Id inexistente ou de outro escritório: 404. Resposta: a cotação.
- `POST /api/cotacoes/{id}/enviado` (muda): além de `A_ENVIAR` -> `AGUARDANDO`, exige total maior que zero; senão 400 com `campos.valores` = "Informe ao menos um valor". Cotação enviada antes da 028 não passa por aqui, então não é afetada.
- `POST /api/cotacoes/{id}/aceitar` (muda): `@RequestBody(required = false)` e sem `consumes`: aceita POST sem corpo e sem Content-Type, e corpo nulo equivale a campos vazios; `prazo` e `areaM2` deixam de ser obrigatórios, e se vierem são validados como hoje (data válida; área maior que zero, até 2 casas). O projeto é criado com `prazo` e `areaM2` possivelmente nulos, tipo da cotação (`titulo`) como hoje. Resposta 201: `{ cotacao, projeto }`.
- `PUT /api/cotacoes/{id}` (novo): edita `titulo`, `descricao`, `areaM2`, `inicioDesejado`, `contatoPreferido`, `canal`, `solicitante.email`, `solicitante.telefone`, com as mesmas validações do `POST /api/cotacoes`; chave ausente não altera, chave `null` limpa o que é opcional. Só em `NOVO`, `A_ENVIAR` e `AGUARDANDO`; senão 409. Corpo vazio: 400 "Informe ao menos um dado do pedido". 404 como acima. Resposta: a cotação.
- `PUT /api/projetos/{id}` (muda): passa a aceitar também `prazo` (data ISO ou `null`) e `areaM2` (maior que zero, até 2 casas, ou `null`), além de `tipo`, `local` e `marcoRotulo`. `POST /api/projetos` continua exigindo os dois (Grill, Q5).
- Projeto: `prazo` e `areaM2` podem ser `null` em `GET /api/projetos` e `GET /api/projetos/{id}`; `GET /api/agenda` não lista projeto sem prazo (filtro `prazo between`) e o painel mostra "Sem prazo definido".
- O lembrete usa `POST /api/tarefas` como está (006), com `projetoId` ausente.

## Dados

Duas migrations (a das cotações na T001, a do projeto na T002), cada uma no próximo número livre depois de trazer a `develop` (hoje seria V12; conferir as `feat/*` abertas):

- `cotacao`: `valor_levantamento`, `valor_estudo`, `valor_anteprojeto`, `valor_executivo`, todas `bigint` nulas, com `check (>= 0 and <= 9999999999)`.
- `projeto`: `prazo` e `area_m2` perdem o `not null` (o `check (area_m2 > 0)` permanece).

Sem backfill: pedidos antigos ficam sem valores.

## Segurança

Rotas novas só para o titular; a equipe recebe 403 como nas demais de cotação. Todas as consultas filtram por `escritorio_id`. Textos do pedido e valores são renderizados como texto.

## Componentes

- **`pedidos.ts`:** tipo `Cotacao` com `valores` e `totalCentavos`; `reais(centavos)` e `centavos(texto)` (única conversão, K4); `proximoDiaUtil(hoje)`; rótulos de etapa; frases do grupo.
- **`Cotacoes.tsx`:** `Detalhe` separado por situação (novo, a enviar, aguardando, aceito), com grupos e disposição de `cotacoes.png`; campos de valor com total ao vivo e gravação ao sair do campo; "Cliente aceitou", "Lembrar de retomar contato", "Ver projetos" e "Editar" discreto; recusar mantém a confirmação.
- **`JanelaPedido.tsx` (novo, usa `Janela`):** formulário do "Editar"; "Salvo" da 024; "A definir" no detalhe quando o dado está vazio ou é o espaço reservado de `dadosNovo.ts` (K3).
- **`Projeto.tsx`, `Projetos.tsx`, `Painel.tsx`, `dadosPainel.ts`, `etapas.ts`:** tipos `prazo: string | null` e `areaM2: number | null`; "Sem prazo definido" e "Área a definir"; projeto sem prazo não conta atraso e vai para o fim da ordenação; "Editar dados" ganha prazo e área.
- **`estilo.css`:** detalhe, valores e celular em coluna única.

## Backend

`CotacaoController`: `SELECT` e `mapear` com os valores; `valores`, `editar`, `enviado` e `aceitar` como acima. `ProjetoServico.criar` ganha um modo em que prazo e área são opcionais, usado só pelo aceite. `ProjetoController`: `projetoJson` sem `toString` em nulo e `editar` com prazo e área. `AgendaController`, `EstudioController` e `PonteController`: tratar prazo nulo (K1).

## Testes

- **Backend:** `CotacoesTest` cobre valores (feliz, negativo, acima do limite, situação errada 409, 404, outro escritório), envio com total zero (400), aceite sem corpo e sem Content-Type e com campos, editar pedido (feliz, validações, 409 aceito); 403 para a equipe e 404 para outro escritório em `valores`, `PUT` do pedido, `enviado` e `aceitar`; `ProjetosTest` cobre editar prazo e área e projeto com nulos na lista, com a agenda sem listá-lo.
- **Unidade (Playwright, sem navegador):** `reais`, `centavos`, `proximoDiaUtil`.
- **Tela (Playwright, `page.route`, relógio fixo):** C1 a C7, no computador e no celular; atualizar `cotacoes.spec.ts` (K2). Prints em `screenshots/` por script temporário apagado depois, comparados com `cotacoes.png`.
