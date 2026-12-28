# Solutions: 030 - Painel igual ao protótipo

## Decisão

Só tela: reorganizar o cálculo da lista de pendências para os dois lugares usarem a mesma, e refazer blocos e estilos do painel. Sem API, sem migration, sem ADR. Enquadra-se em `docs/arquitetura.md`.

## Contrato de API

Nenhum. O painel continua lendo `/api/agenda`, `/api/tarefas`, `/api/projetos`, `/api/avisos`, `/api/cotacoes`, `/api/contas` (titular) e o Estúdio já carregado pela `Casca`. Usa `nome` e `local`, que já vêm nas respostas (029 e agenda).

## Dados

Nenhum.

## Segurança

Sem rota nova; o titular continua sendo o único a ver contas, avisos e cotações. Textos renderizados como texto.

## Componentes

- **`pendencias.tsx`:** o provedor guarda só as fontes (`avisos`, `cotacoes`, `contas`, `tarefas`), `carregando`, `falhas`, `recarregar` e `contadorCotacoes`. Novo hook `useListaPrecisaDeVoce(trabalhos?)` devolve `{ itens, total, carregando, falhas, recarregar }`, calculado com `itensPrecisaDeVoce` e os trabalhos recebidos. É a única fonte da lista (R1).
- **`Layout.tsx`:** `Casca` passa `estudio.dados?.trabalhos` ao `Sino`.
- **`Avisos.tsx` (`Sino`):** recebe `trabalhos` por prop e usa o hook; total e lista incluem "Agente terminou".
- **`Painel.tsx`:** `PrecisaDeVoce` usa o mesmo hook com `useEstudio().dados?.trabalhos` e deixa de carregar `avisos` e `tarefas` por conta própria (as fontes `agenda`, `projetos`, `cotacoes` e `contas` ficam para "Hoje", indicadores e projetos). `Hoje` ganha o local (US2). Os quatro `Cartao` passam a usar os textos da US3. Os cartões de projeto viram `LinhaProjeto` (US4).
- **`dadosPainel.ts`:** o título de conta em atraso usa `c.nome` (US1.2); `indicadores` devolve também `mesAtual` (nome do mês), `receber.emAtraso` (todos os meses) e `saldoAtraso` (só os do mês, R2); `LIMITE_PROJETOS` fica em 5.
- **`LinhaProjeto` (em `Painel.tsx`):** `Link` para `/projetos/{id}` com nome, `ROTULO_ETAPA`, `ol` de cinco `li` marcados por `situacaoEtapa` (`faixa-feita`, `faixa-atual`, sem classe) e `marcoTexto(p)`; o `aria-label` da faixa é a etapa atual.
- **`estilo.css`:** blocos "Hoje" e "Projetos em andamento" como `painel.png`; linha de projeto em três colunas que quebram no celular; faixa de cinco passos de 5 px; remover o que ficar sem uso (`.cartao-*` só se nenhum outro lugar usar; conferir com Grep). Sem o `.cartoes` no painel, o `.conteudo:has(.cartoes)` deixa de se aplicar a ele (K2) e vale o `.conteudo` de 1304 px (1240 px de conteúdo, alvo da asserção). A tela de Projetos não muda.

## Testes

- **Tela (Playwright, `page.route`, relógio fixo):** C1 a C6, no computador e no celular; atualizar `painel.spec.ts` e o teste do sino (K1) e manter o de `estudio.spec.ts` ("Agente terminou" no painel). Prints em `screenshots/` por script temporário apagado depois, comparados manualmente com `painel.png` e `celular-painel.png`.
- **Unidade:** não há runner de unidade no frontend; a ordem e o texto das contas ficam cobertos pelo Playwright.
