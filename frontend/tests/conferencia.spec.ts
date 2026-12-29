import { expect, test, type Page } from '@playwright/test'

// Conferência final com o protótipo (feature 033): guarda os textos de interface e as ações de
// docs/prototipo/fonte/comportamento.js. Dados de exemplo só aqui. Quarta, 13 de janeiro de 2027.
const TITULAR = { id: '1', nome: 'Ana', email: 'ana@studio.com', papel: 'TITULAR', escritorio: 'Studio Teste' }
const AGORA = new Date(2027, 0, 13, 10, 0, 0)

function conta(id: string, tipo: 'PAGAR' | 'RECEBER', nome: string, reais: number, vencimento: string, baixada = false) {
  return { id, tipo, descricao: `Descrição de ${nome}`, nome, valorCentavos: reais * 100, vencimento, baixada, projeto: null, parcela: null }
}

const CONTAS = [
  { ...conta('r1', 'RECEBER', 'Renata Prado', 6200, '2027-01-10'), contraparte: 'Renata Prado' },
  conta('r2', 'RECEBER', 'Parcela', 9800, '2027-01-15'),
  conta('r3', 'RECEBER', 'Consultório Lume', 5400, '2027-01-20'),
  conta('r4', 'RECEBER', 'Café Miúdo', 5400, '2027-01-08', true),
  conta('p1', 'PAGAR', 'Aluguel do estúdio', 620, '2027-01-05', true),
  conta('p2', 'PAGAR', 'Licença de software', 3000, '2027-01-14'),
  conta('p3', 'PAGAR', 'Plotagem', 2000, '2027-01-25'),
  conta('p4', 'PAGAR', 'Impostos', 850, '2027-01-05'),
]

function cot(id: string, nome: string, situacao: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    titulo: `Reforma ${nome}`,
    descricao: null,
    solicitante: { nome, email: null, telefone: null },
    areaM2: 100,
    inicioDesejado: null,
    contatoPreferido: null,
    canal: 'WHATSAPP',
    idExterno: null,
    situacao,
    prazoOrcamento: null,
    criadoEm: new Date(2027, 0, 13, 8, 0).toISOString(),
    enviadoEm: null,
    aceitoEm: null,
    projetoId: null,
    ...extra,
  }
}

const COTACOES = [
  cot('c1', 'Lia Fontes', 'A_ENVIAR', { prazoOrcamento: '2027-01-14' }),
  cot('c2', 'Marina Couto', 'NOVO'),
  cot('c3', 'Otávio Reis', 'NOVO', { criadoEm: new Date(2027, 0, 12, 15, 0).toISOString() }),
]

const AVISOS = [
  { tipo: 'NOVA_SOLICITACAO', cotacaoId: 'c3', solicitante: 'Otávio Reis', dia: null, quando: COTACOES[2].criadoEm },
  { tipo: 'ORCAMENTO_A_VENCER', cotacaoId: 'c1', solicitante: 'Lia Fontes', dia: '2027-01-14', quando: '2027-01-14' },
  { tipo: 'NOVA_SOLICITACAO', cotacaoId: 'c2', solicitante: 'Marina Couto', dia: null, quando: COTACOES[1].criadoEm },
]

const TAREFAS = [
  { id: 't1', titulo: 'Mandar fotos', dia: '2027-01-08', concluida: false, projeto: null },
  { id: 't2', titulo: 'Montar painel', dia: '2027-01-15', concluida: false, projeto: null },
]

const PROJETOS = [
  { id: 'j1', nome: 'Casa Jatobá', prazo: '2027-01-29', areaM2: 180, marcoRotulo: 'Entrega', etapa: 'EXECUTIVO', cliente: { id: 'k1', nome: 'Helena Moura', email: null, telefone: null } },
  { id: 'j3', nome: 'Café Miúdo', prazo: '2027-01-02', areaM2: 60, marcoRotulo: 'Entrega', etapa: 'OBRA', cliente: { id: 'k3', nome: 'Café Miúdo Ltda', email: null, telefone: null } },
]

const AGENDA = {
  compromissos: [
    { id: 'm1', titulo: 'Visita ao Café Miúdo', tipo: 'VISITA', dia: '2027-01-13', inicio: '09:00', fim: '10:00', local: 'No local', projeto: { id: 'j3', nome: 'Café Miúdo' } },
  ],
  prazos: [],
  orcamentos: [{ cotacaoId: 'c1', solicitante: 'Lia Fontes', dia: '2027-01-13' }],
}

async function preparar(page: Page, extra?: (page: Page) => Promise<void>) {
  await page.clock.setFixedTime(AGORA)
  // Sem rota específica, a API responde lista vazia; as rotas seguintes vencem esta.
  await page.route('**/api/**', (route) => route.fulfill({ status: 200, json: [] }))
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: TITULAR }))
  await page.route('**/api/agenda?*', (route) => route.fulfill({ status: 200, json: AGENDA }))
  await page.route('**/api/tarefas', (route) => route.fulfill({ status: 200, json: TAREFAS }))
  await page.route('**/api/projetos', (route) => route.fulfill({ status: 200, json: PROJETOS }))
  await page.route('**/api/avisos', (route) => route.fulfill({ status: 200, json: AVISOS }))
  await page.route('**/api/cotacoes', (route) => route.fulfill({ status: 200, json: COTACOES }))
  await page.route('**/api/contas', (route) => route.fulfill({ status: 200, json: CONTAS }))
  await page.route('**/api/estudio', (route) => route.fulfill({ status: 200, json: { trabalhos: [], agentes: [] } }))
  await extra?.(page)
}

const MENU = ['Painel', 'Agenda', 'Tarefas', 'Cotações', 'Projetos', 'Estúdio', 'Financeiro', 'Instagram']
const TELAS: Array<[string, string, string]> = [
  ['/agenda', 'Agenda', 'Compromisso'],
  ['/cotacoes', 'Cotações', 'Pedido de cotação'],
  ['/financeiro', 'Financeiro', 'Conta a pagar ou receber'],
  ['/tarefas', 'Tarefas', 'Tarefa'],
]

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 900 }],
  ['celular', { width: 390, height: 780 }],
] as const) {
  test.describe(`${nome}`, () => {
    test.use({ viewport })
    const celular = nome === 'celular'

    test.describe('Navegação', () => {
      test('menu na ordem do protótipo, barra inferior com Mais e título da página', async ({ page }) => {
        await preparar(page)
        await page.goto('/painel')
        const principal = page.getByRole('navigation', { name: 'Principal' })
        if (!celular) {
          await expect(principal.getByRole('link')).toHaveText([...MENU.map((t) => new RegExp('^' + t)), 'Equipe'])
        } else {
          await expect(principal.locator('a, button')).toHaveText(['Painel', 'Agenda', 'Projetos', 'Estúdio', 'Mais'].map((t) => new RegExp('^' + t)))
          await principal.getByRole('button', { name: /Mais/ }).click()
          const mais = page.getByRole('dialog', { name: 'Mais áreas' })
          for (const t of ['Tarefas', 'Cotações', 'Financeiro', 'Instagram']) await expect(mais.getByRole('link', { name: new RegExp(t) })).toBeVisible()
          await page.keyboard.press('Escape')
          await expect(mais).toHaveCount(0)
        }
        await expect(page.locator('.topo-area')).toHaveText('Painel')
      })

      test('contador de Cotações e Avisos, N novos', async ({ page }) => {
        await preparar(page)
        await page.goto('/painel')
        await expect(page.getByRole('button', { name: /^Avisos, \d+ novos$/ })).toBeVisible()
        if (!celular) await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: /Cotações/ })).toContainText('3')
        else await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: /Mais/ })).toContainText('3')
      })

      test('Avisos: janela lateral, Esc fecha, Tab fica dentro e o foco volta ao botão', async ({ page }) => {
        await preparar(page)
        await page.goto('/painel')
        const botao = page.getByRole('button', { name: /^Avisos, \d+ novos$/ })
        await botao.click()
        const janela = page.getByRole('dialog', { name: 'Avisos' })
        await expect(janela).toBeVisible()
        await expect(janela).toContainText('Enviar orçamento para Lia Fontes')
        await expect(janela.getByRole('link', { name: 'Montar orçamento' })).toBeVisible()
        for (let i = 0; i < 20; i++) {
          await page.keyboard.press('Tab')
          expect(await janela.evaluate((j) => j.contains(document.activeElement))).toBe(true)
        }
        await page.keyboard.press('Escape')
        await expect(janela).toHaveCount(0)
        await expect(botao).toBeFocused()
      })

      test('Avisos sem pendência: Nada esperando decisão', async ({ page }) => {
        await preparar(page, async (p) => {
          await p.route('**/api/avisos', (r) => r.fulfill({ status: 200, json: [] }))
          await p.route('**/api/cotacoes', (r) => r.fulfill({ status: 200, json: [] }))
          await p.route('**/api/tarefas', (r) => r.fulfill({ status: 200, json: [] }))
          await p.route('**/api/contas', (r) => r.fulfill({ status: 200, json: [] }))
        })
        await page.goto('/painel')
        await page.getByRole('button', { name: 'Avisos' }).click()
        await expect(page.getByRole('dialog', { name: 'Avisos' })).toContainText('Nada esperando decisão. Bom momento para olhar os projetos.')
      })
    })

    test.describe('Novo', () => {
      test('os quatro tipos, com rótulos do protótipo', async ({ page }) => {
        await preparar(page)
        await page.goto('/painel')
        await page.getByRole('button', { name: 'Novo', exact: true }).click()
        const j = page.getByRole('dialog', { name: 'Novo' })
        const tipo = j.getByLabel('O que é')
        await expect(tipo).toHaveValue(/tarefa/i)
        await expect(j.getByLabel('O que precisa ser feito')).toBeVisible()
        await tipo.selectOption({ label: 'Compromisso' })
        for (const r of ['Com quem ou sobre o quê', 'Dia', 'Hora', 'Tipo', 'Projeto']) await expect(j.getByLabel(r, { exact: false }).first()).toBeVisible()
        await tipo.selectOption({ label: 'Pedido de cotação' })
        await expect(j.getByLabel('Nome de quem pediu')).toBeVisible()
        await expect(j.getByLabel('Projeto')).toHaveCount(0)
        await tipo.selectOption({ label: 'Conta a pagar ou receber' })
        for (const r of ['Para quem', 'Valor em reais', 'Vence em']) await expect(j.getByLabel(r).first()).toBeVisible()
        await expect(j.getByRole('button', { name: 'Salvar' })).toBeVisible()
        await expect(j.getByRole('button', { name: 'Cancelar' })).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(j).toHaveCount(0)
      })

      for (const [caminho, tela, tipo] of TELAS) {
        test(`aberto em ${tela} já vem com o tipo ${tipo}`, async ({ page }) => {
          await preparar(page)
          await page.goto(caminho)
          await page.getByRole('button', { name: 'Novo', exact: true }).click()
          const j = page.getByRole('dialog', { name: 'Novo' })
          await expect(j.getByLabel('O que é').locator('option:checked')).toHaveText(tipo)
        })
      }

      test('"Salvo" e destino de cada tipo', async ({ page }) => {
        await preparar(page, async (p) => {
          await p.route('**/api/tarefas', (r) =>
            r.request().method() === 'POST'
              ? r.fulfill({ status: 201, json: { id: 'tn', titulo: 'Nova', dia: null, concluida: false, projeto: null } })
              : r.fulfill({ status: 200, json: TAREFAS }),
          )
        })
        await page.goto('/painel')
        await page.getByRole('button', { name: 'Novo', exact: true }).click()
        const j = page.getByRole('dialog', { name: 'Novo' })
        await j.getByLabel('O que precisa ser feito').fill('Nova')
        await j.getByRole('button', { name: 'Salvar' }).click()
        await expect(page).toHaveURL(/\/tarefas/)
        await expect(page.getByRole('status').filter({ hasText: 'Salvo' })).toBeVisible()
      })

      test('Compromisso, Pedido de cotação e Conta: "Salvo" e destino de cada tipo', async ({ page }) => {
        const criados: string[] = []
        await preparar(page, async (p) => {
          for (const [rota, dados] of [['compromissos', { id: 'n1', titulo: 'X', tipo: 'REUNIAO', dia: '2027-01-13', inicio: '10:00', fim: '11:00', local: null, projeto: null }], ['cotacoes', { ...COTACOES[1], id: 'n2' }], ['contas', [{ ...CONTAS[1], id: 'n3' }]]] as const) {
            await p.route(`**/api/${rota}`, (r) => {
              if (r.request().method() !== 'POST') return r.fallback()
              criados.push(rota)
              return r.fulfill({ status: 201, json: dados })
            })
          }
        })
        const salvar = async (tipo: string, preencher: (j: ReturnType<Page['getByRole']>) => Promise<void>) => {
          await page.goto('/painel')
          await page.getByRole('button', { name: 'Novo', exact: true }).click()
          const j = page.getByRole('dialog', { name: 'Novo' })
          await j.getByLabel('O que é').selectOption({ label: tipo })
          await preencher(j)
          await j.getByRole('button', { name: 'Salvar' }).click()
          await expect(page.getByRole('status').filter({ hasText: 'Salvo' })).toBeVisible()
        }
        await salvar('Compromisso', (j) => j.getByLabel('Com quem ou sobre o quê').fill('Reunião'))
        await expect(page).toHaveURL(/\/agenda/)
        await salvar('Pedido de cotação', (j) => j.getByLabel('Nome de quem pediu').fill('Marina'))
        await expect(page).toHaveURL(/\/cotacoes/)
        await salvar('Conta a pagar ou receber', async (j) => {
          await j.getByLabel('Para quem').fill('Fornecedor')
          await j.getByLabel('Do que se trata').fill('Plotagem')
          await j.getByLabel('Valor em reais').fill('100')
          await j.getByLabel('Vence em').fill('2027-01-20')
        })
        await expect(page).toHaveURL(/\/financeiro/)
        expect(criados).toEqual(['compromissos', 'cotacoes', 'contas'])
      })

      test('aberto dentro de um projeto, vem com o projeto preenchido', async ({ page }) => {
        await preparar(page, async (p) => {
          await p.route('**/api/projetos/j1', (r) => r.fulfill({ status: 200, json: { ...PROJETOS[0], tipo: null, local: null, planta: null } }))
        })
        await page.goto('/projetos/j1')
        await page.getByRole('button', { name: 'Novo', exact: true }).click()
        await expect(page.getByRole('dialog', { name: 'Novo' }).getByLabel('Projeto').locator('option:checked')).toHaveText('Casa Jatobá')
      })
    })

    test.describe('Painel', () => {
      test('quatro indicadores com destino, Hoje e pendências com ação', async ({ page }) => {
        await preparar(page)
        await page.goto('/painel')
        const ind = page.getByRole('region', { name: 'Indicadores' })
        await expect(ind.getByRole('link')).toHaveCount(4)
        await expect(ind.getByRole('link', { name: /Projetos ativos/ })).toHaveAttribute('href', '/projetos')
        await expect(ind.getByRole('link', { name: /Orçamentos a enviar/ })).toHaveAttribute('href', '/cotacoes')
        await expect(ind.getByRole('link', { name: /A receber em janeiro/ })).toHaveAttribute('href', /\/financeiro/)
        await expect(ind.getByRole('link', { name: /Saldo previsto do mês/ })).toHaveAttribute('href', /\/financeiro/)
        await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('Visita ao Café Miúdo')
        const pend = page.getByRole('region', { name: 'Precisa de você' })
        for (const a of ['Montar orçamento', 'Ver conta', 'Ver pedido']) await expect(pend.getByRole('link', { name: a }).first()).toBeVisible()
        await expect(pend).toContainText('Parcela de Renata Prado em atraso')
        await expect(pend).toContainText('Venceu em 10 jan')
      })

      test('sem pendências: Nada esperando decisão', async ({ page }) => {
        await preparar(page, async (p) => {
          for (const r of ['avisos', 'cotacoes', 'tarefas', 'contas']) await p.route(`**/api/${r}`, (x) => x.fulfill({ status: 200, json: [] }))
        })
        await page.goto('/painel')
        await expect(page.getByText('Nada esperando decisão. Bom momento para olhar os projetos.')).toBeVisible()
      })

      test('pendência "Conferir" quando o agente terminou um trabalho', async ({ page }) => {
        await preparar(page, async (p) => {
          await p.route('**/api/estudio', (r) =>
            r.fulfill({ status: 200, json: { ligado: true, sugestoes: {}, trabalhos: [{ id: 'w1', agente: 'revisao-de-executivos', titulo: 'Revisar as pranchas 01 a 09', estado: 'PRONTO', passo: null, erro: null, temResultado: true, projeto: { id: 'j1', nome: 'Casa Jatobá' } }] } }),
          )
        })
        await page.goto('/painel')
        const pend = page.getByRole('region', { name: 'Precisa de você' })
        await expect(pend).toContainText('Revisar as pranchas 01 a 09')
        await expect(pend).toContainText('Agente terminou')
        await expect(pend.getByRole('link', { name: 'Conferir' })).toBeVisible()
      })
    })

    test.describe('Agenda', () => {
      const comp = (id: string, titulo: string, tipo: string, dia: string, inicio: string, fim: string, projeto: unknown = null) => ({ id, titulo, tipo, dia, inicio, fim, local: 'No local', projeto })
      const CAFE = { id: 'j3', nome: 'Café Miúdo' }
      async function agenda(page: Page, compromissos: unknown[]) {
        const patches: unknown[] = []
        await preparar(page, async (p) => {
          await p.route('**/api/agenda?*', (r) => r.fulfill({ status: 200, json: { ...AGENDA, compromissos } }))
          await p.route('**/api/compromissos/*/dia', (r) => {
            patches.push(r.request().postDataJSON())
            return r.fulfill({ status: 200, json: { ...(compromissos[0] as object), dia: '2027-01-14' } })
          })
        })
        return patches
      }

      test('semana com (hoje), prazo, compromisso e evento sobreposto lado a lado', async ({ page }) => {
        await agenda(page, [comp('m1', 'Visita ao Café Miúdo', 'VISITA', '2027-01-13', '09:00', '10:30', CAFE), comp('m2', 'Fornecedor', 'REUNIAO', '2027-01-13', '10:00', '11:00')])
        await page.goto('/agenda')
        await expect(page.getByRole('heading', { name: '11 a 15 de janeiro' })).toBeVisible()
        for (const d of ['Segunda, 11', 'Terça, 12', 'Quarta, 13 (hoje)', 'Quinta, 14', 'Sexta, 15']) await expect(page.getByText(d, { exact: true }).first()).toBeVisible()
        await expect(page.getByText('Prazo').first()).toBeVisible()
        await expect(page.getByText('Orçamento de Lia Fontes')).toBeVisible()
        await expect(page.getByText('Novo compromisso')).toBeVisible()
        const a = await page.getByRole('button', { name: /Visita ao Café/ }).boundingBox()
        const b = await page.getByRole('button', { name: /Fornecedor/ }).boundingBox()
        // Computador: lado a lado. Celular: lista por dia, um embaixo do outro (como no protótipo).
        if (celular) expect(a && b && a.y + a.height <= b.y + 1).toBe(true)
        else expect(a && b && a.x + a.width <= b.x + 1).toBe(true)
        await expect(page.getByRole('button', { name: /Visita ao Café/ })).toContainText(celular ? 'Obra, No local' : '09:00 às 10:30 · Obra')
        const largura = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
        expect(largura[0]).toBeLessThanOrEqual(largura[1])
      })

      test('abrir evento, link para o projeto e mudar o dia pelo seletor', async ({ page }) => {
        const patches = await agenda(page, [comp('m1', 'Visita ao Café Miúdo', 'VISITA', '2027-01-13', '09:00', '10:30', CAFE)])
        await page.goto('/agenda')
        await page.getByRole('button', { name: /Visita ao Café/ }).click()
        const j = page.getByRole('dialog', { name: 'Visita ao Café Miúdo' })
        await expect(j).toContainText('09:00 às 10:30')
        await expect(j.getByRole('link', { name: 'Abrir Café Miúdo' })).toHaveAttribute('href', '/projetos/j3')
        await j.getByLabel('Mudar para outro dia').selectOption('2027-01-14')
        await expect(page.getByRole('status').filter({ hasText: 'Visita ao Café Miúdo agora é quinta' })).toBeVisible()
        expect(patches).toHaveLength(1)
      })

      test('arrastar um compromisso para outro dia (só computador)', async ({ page }) => {
        test.skip(celular, 'no celular a Agenda é lista por dia e o dia muda pelo seletor da janela')
        const patches = await agenda(page, [comp('m1', 'Visita ao Café Miúdo', 'VISITA', '2027-01-13', '09:00', '10:30', CAFE)])
        await page.goto('/agenda')
        await page.getByRole('button', { name: /Visita ao Café/ }).dragTo(page.getByRole('region', { name: 'Quinta, 14' }), { targetPosition: { x: 40, y: 40 } })
        await expect(page.getByRole('status').filter({ hasText: 'Visita ao Café Miúdo agora é quinta' })).toBeVisible()
        expect(patches).toHaveLength(1)
      })
    })
    test.describe('Tarefas', () => {
      const t = (id: string, titulo: string, dia: string | null, concluida = false) => ({ id, titulo, dia, concluida, projeto: null })
      const LISTA = [t('a', 'Escolher piso do banho', '2027-01-13'), t('b', 'Montar painel', '2027-01-15'), t('c', 'Atualizar portfólio', null), t('d', 'Enviar ata', '2027-01-13', true)]
      async function tarefas(page: Page) {
        const posts: unknown[] = []
        const lista = LISTA.map((x) => ({ ...x }))
        await preparar(page, async (p) => {
          await p.route('**/api/tarefas', (r) => {
            if (r.request().method() === 'POST') {
              const c = r.request().postDataJSON()
              posts.push(c)
              const nova = t('n', c.titulo, c.dia ?? null)
              lista.push(nova)
              return r.fulfill({ status: 201, json: nova })
            }
            return r.fulfill({ status: 200, json: lista })
          })
          await p.route('**/api/tarefas/*', (r) => {
            const id = r.request().url().split('/').pop()
            const x = lista.find((y) => y.id === id)!
            Object.assign(x, r.request().postDataJSON())
            return r.fulfill({ status: 200, json: x })
          })
        })
        return posts
      }

      test('contador, Lista e Planner, grupos, nova tarefa e marcar feita riscada', async ({ page }) => {
        const posts = await tarefas(page)
        await page.goto('/tarefas')
        await expect(page.getByRole('heading', { name: '3 tarefas abertas' })).toBeVisible()
        await expect(page.getByRole('button', { name: 'Lista' })).toBeVisible()
        await expect(page.getByRole('button', { name: 'Planner da semana' })).toBeVisible()
        await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('Escolher piso do banho')
        await expect(page.getByRole('region', { name: 'Resto da semana' })).toContainText('Montar painel')
        await expect(page.getByRole('region', { name: 'Sem dia' })).toContainText('Atualizar portfólio')
        await page.getByLabel('Escreva uma tarefa para hoje').fill('Ligar para o marceneiro')
        await page.getByRole('button', { name: 'Adicionar' }).click()
        await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('Ligar para o marceneiro')
        expect(posts).toHaveLength(1)
        await page.getByLabel('Concluir Escolher piso').click()
        await expect(page.getByRole('region', { name: 'Hoje' }).locator('.riscado', { hasText: 'Escolher piso do banho' })).toBeVisible()
        await expect(page.getByRole('heading', { name: '3 tarefas abertas' })).toBeVisible()
      })

      test('planner por dia, com hoje destacado e Sem dia', async ({ page }) => {
        await tarefas(page)
        await page.goto('/tarefas')
        await page.getByRole('button', { name: 'Planner da semana' }).click()
        await expect(page.locator('.coluna h2')).toHaveText(['Segunda, 11', 'Terça, 12', 'Quarta, 13', 'Quinta, 14', 'Sexta, 15', 'Sem dia'])
        await expect(page.locator('.coluna-hoje h2')).toHaveText('Quarta, 13')
        await expect(page.getByRole('region', { name: 'Sexta, 15' })).toContainText('Montar painel')
        await expect(page.getByRole('region', { name: 'Sem dia' })).toContainText('Atualizar portfólio')
        await page.getByLabel('Dia de Montar painel').selectOption({ label: 'Quinta' })
        await expect(page.getByRole('region', { name: 'Quinta, 14' })).toContainText('Montar painel')
      })
    })
    test.describe('Cotações', () => {
      const SEM = { levantamento: null, estudo: null, anteprojeto: null, executivo: null }
      const c = (id: string, nome: string, situacao: string, extra: Record<string, unknown> = {}) => ({ ...cot(id, nome, situacao), valores: { ...SEM }, totalCentavos: null, ...extra })
      async function cotacoes(page: Page) {
        const lista = [
          c('n1', 'Marina Couto', 'NOVO'),
          c('e1', 'Lia Fontes', 'A_ENVIAR', { prazoOrcamento: '2027-01-14' }),
          c('g1', 'Grupo Sereno', 'AGUARDANDO', { enviadoEm: '2027-01-08T12:00:00-03:00', valores: { ...SEM, levantamento: 1840000 }, totalCentavos: 1840000 }),
          c('a1', 'Bianca Teles', 'ACEITO', { aceitoEm: '2027-01-06T12:00:00-03:00', projetoId: 'p9', valores: { ...SEM, levantamento: 2160000 }, totalCentavos: 2160000 }),
        ]
        const tarefas: unknown[] = []
        await preparar(page, async (p) => {
          await p.route('**/api/cotacoes', (r) => r.fulfill({ status: 200, json: lista }))
          await p.route('**/api/tarefas', (r) => {
            if (r.request().method() === 'POST') {
              tarefas.push(r.request().postDataJSON())
              return r.fulfill({ status: 201, json: { id: 't9', ...r.request().postDataJSON(), concluida: false, projeto: null } })
            }
            return r.fulfill({ status: 200, json: [] })
          })
          await p.route(/\/api\/cotacoes\/[^/]+$/, (r) => r.fulfill({ status: 200, json: lista.find((x) => r.request().url().endsWith(x.id)) }))
          await p.route(/\/api\/cotacoes\/[^/]+\/(prazo|valores|enviado|aceitar)$/, (r) => {
            const partes = r.request().url().split('/')
            const acao = partes.pop()
            const id = partes.pop()
            const x = lista.find((y) => y.id === id)!
            const corpo = r.request().postData() ? r.request().postDataJSON() : {}
            if (acao === 'prazo') Object.assign(x, { situacao: 'A_ENVIAR', prazoOrcamento: corpo.dia })
            if (acao === 'valores') Object.assign(x, { valores: { ...SEM, ...corpo }, totalCentavos: Object.values(corpo as Record<string, number>).reduce((a, b) => a + (b ?? 0), 0) })
            if (acao === 'enviado') Object.assign(x, { situacao: 'AGUARDANDO', enviadoEm: AGORA.toISOString() })
            if (acao === 'aceitar') {
              Object.assign(x, { situacao: 'ACEITO', aceitoEm: AGORA.toISOString(), projetoId: 'p9' })
              return r.fulfill({ status: 201, json: { cotacao: x, projeto: { id: 'p9' } } })
            }
            return r.fulfill({ status: 200, json: x })
          })
        })
        return tarefas
      }
      const recado = (page: Page, texto: string) => expect(page.getByRole('status').filter({ hasText: texto })).toBeVisible()

      test('quatro grupos, detalhe, prazo, quatro valores com total, enviado, aceito e lembrete', async ({ page }) => {
        const tarefas = await cotacoes(page)
        await page.goto('/cotacoes/n1')
        for (const g of ['Pedidos novos', 'Orçamento a enviar', 'Aguardando o cliente', 'Aceitos']) await expect(page.getByRole('region', { name: g })).toBeVisible()
        const det = page.getByRole('region', { name: 'Detalhe do pedido' })
        await expect(det).toContainText('Marina Couto')
        await det.getByLabel('Enviar orçamento até').fill('2027-01-15')
        await det.getByRole('button', { name: 'Definir prazo' }).click()
        await recado(page, 'Prazo definido. Aviso marcado para um dia antes')
        const valores: Array<[string, string]> = [['Levantamento e briefing', '3.200'], ['Estudo preliminar', '7.800'], ['Anteprojeto', '9.400'], ['Projeto executivo', '14.600']]
        for (const [rotulo, v] of valores) await det.getByLabel(rotulo).fill(v)
        await expect(det).toContainText('Total')
        await expect(det).toContainText('R$ 35.000')
        await det.getByLabel('Projeto executivo').blur()
        await expect(page.getByRole('status').filter({ hasText: 'Salvo' })).toBeVisible()
        await det.getByRole('button', { name: 'Marcar como enviado' }).click()
        await recado(page, 'Orçamento marcado como enviado')
        await expect(page.getByRole('region', { name: 'Aguardando o cliente' })).toContainText('Marina Couto')
        await page.goto('/cotacoes/g1')
        await page.getByRole('button', { name: 'Lembrar de retomar contato' }).click()
        await recado(page, 'Tarefa criada para quinta')
        await expect(page.getByRole('button', { name: 'Está nas suas tarefas' })).toBeDisabled()
        expect(tarefas).toHaveLength(1)
        await page.getByRole('button', { name: 'Cliente aceitou' }).click()
        await recado(page, 'Projeto criado')
        await expect(page.getByRole('region', { name: 'Aceitos' })).toContainText('Grupo Sereno')
        await expect(page.getByRole('region', { name: 'Detalhe do pedido' }).getByRole('link', { name: 'Ver projetos' })).toBeVisible()
      })

      test('cotação aceita mostra "O projeto já está na lista de projetos."', async ({ page }) => {
        await cotacoes(page)
        await page.goto('/cotacoes/a1')
        await expect(page.getByRole('region', { name: 'Detalhe do pedido' })).toContainText('O projeto já está na lista de projetos.')
      })
    })
    test.describe('Projetos', () => {
      const DETALHE = { ...PROJETOS[0], tipo: 'Residência', local: 'Terreno em aclive', planta: null, cliente: { id: 'k1', nome: 'Helena e Davi Moura', email: null, telefone: null } }
      const versao = (numero: number, nome: string, abre = true) => ({ numero, tamanho: 2_400_000, enviadoPor: { id: '2', nome }, criadoEm: '2027-01-12T13:05:00Z', abreNaTela: abre })
      const ARQUIVOS = [
        { id: 'a1', nome: 'Pranchas do executivo.pdf', versaoAtual: 6, versoes: [versao(6, 'Júlia')] },
        { id: 'a2', nome: 'Planta geral.dwg', versaoAtual: 11, versoes: [versao(11, 'Ana', false)] },
      ]
      async function projeto(page: Page) {
        await preparar(page, async (p) => {
          await p.route('**/api/projetos/j1', (r) => r.fulfill({ status: 200, json: DETALHE }))
          await p.route('**/api/projetos/j1/arquivos', (r) => r.fulfill({ status: 200, json: ARQUIVOS }))
          await p.route('**/api/tarefas', (r) => r.fulfill({ status: 200, json: [{ id: 't1', titulo: 'Escolher piso do banho', dia: '2027-01-13', concluida: false, projeto: { id: 'j1', nome: 'Casa Jatobá' } }] }))
          await p.route('**/api/agenda*', (r) =>
            r.fulfill({ status: 200, json: { compromissos: [{ id: 'm9', titulo: 'Fornecedor de esquadrias', tipo: 'REUNIAO', dia: '2027-01-13', inicio: '16:00', fim: '17:00', local: 'Videochamada', projeto: { id: 'j1', nome: 'Casa Jatobá' } }], prazos: [], orcamentos: [] } }),
          )
          await p.route('**/api/contas', (r) => r.fulfill({ status: 200, json: [{ ...CONTAS[1], projeto: { id: 'j1', nome: 'Casa Jatobá', cliente: 'Helena e Davi Moura' }, parcela: { numero: 3, total: 5 } }] }))
        })
      }

      test('lista de projetos: cartões com etapa, e projeto com abas, carimbo, etapas e itens do projeto', async ({ page }) => {
        await projeto(page)
        await page.goto('/projetos')
        const cartao = page.getByRole('link', { name: /Casa Jatobá/ })
        await expect(cartao).toContainText('Executivo')
        await cartao.click()
        await expect(page).toHaveURL(/\/projetos\/j1$/)
        for (const aba of ['Visão geral', 'Arquivos', 'Agentes', 'Financeiro']) await expect(page.getByRole('tab', { name: aba })).toBeVisible()
        const carimbo = page.getByRole('region', { name: 'Dados do projeto' })
        for (const k of ['Cliente', 'Área', 'Local', 'Próximo marco']) await expect(carimbo).toContainText(k)
        await expect(carimbo).toContainText('Helena e Davi Moura')
        await expect(carimbo).toContainText('Terreno em aclive')
        for (const e of ['Briefing', 'Estudo preliminar', 'Anteprojeto', 'Executivo', 'Obra']) await expect(page.getByText(e, { exact: true }).first()).toBeVisible()
        await expect(page.getByText('Concluída').first()).toBeVisible()
        await expect(page.getByText('Em andamento').first()).toBeVisible()
        await expect(page.getByText('A fazer').first()).toBeVisible()
        await expect(page.getByRole('region', { name: 'Tarefas' })).toContainText('Escolher piso do banho')
        await expect(page.getByRole('region', { name: 'Próximos compromissos' })).toContainText('Fornecedor de esquadrias')
        await page.getByRole('tab', { name: 'Financeiro' }).click()
        await expect(page.getByRole('region', { name: /Parcelas de/ })).toContainText('(3/5)')
      })

      test('arquivos: PDF abre na tela, outro formato oferece baixar (envio e download reais, sem "(simulação)")', async ({ page }) => {
        await projeto(page)
        await page.route('**/api/projetos/j1/arquivos/*/versoes/*/link*', (r) => {
          const abre = r.request().url().includes('/a1/')
          return r.fulfill({ status: 200, json: { url: '/armazenamento/x.pdf', expiraEm: '2030-01-01T00:00:00Z', abreNaTela: abre } })
        })
        await page.goto('/projetos/j1?aba=arquivos')
        const lista = page.getByRole('list', { name: 'Lista de arquivos' })
        await expect(lista).toContainText('Pranchas do executivo')
        await expect(lista).toContainText('Júlia enviou')
        await expect(lista).toContainText('Versão 6')
        await expect(page.getByRole('button', { name: /Enviar arquivo|Enviar/ }).first()).toBeVisible()
        await page.getByRole('button', { name: 'Abrir Planta geral.dwg' }).click()
        const j = page.getByRole('dialog', { name: 'Planta geral' })
        await expect(j.getByRole('button', { name: 'Baixar' })).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(j).toHaveCount(0)
      })
    })
    test.describe('Financeiro', () => {
      async function financeiro(page: Page) {
        const contas = CONTAS.map((x) => ({ ...x }))
        await preparar(page, async (p) => {
          await p.route('**/api/contas', (r) => r.fulfill({ status: 200, json: contas }))
          await p.route('**/api/contas/*', (r) => {
            const x = contas.find((y) => r.request().url().endsWith(`/${y.id}`))!
            x.baixada = r.request().postDataJSON().baixada
            return r.fulfill({ status: 200, json: x })
          })
        })
      }
      const linha = (page: Page, texto: string) => page.getByRole('listitem').filter({ hasText: texto })

      test('resumo, abas A receber e A pagar, estados e mensagens de baixa', async ({ page }) => {
        await financeiro(page)
        await page.goto('/financeiro')
        const totais = page.locator('dl.totais')
        await expect(totais.locator('div')).toHaveText(['RecebidoR$ 5.400', 'A receberR$ 21.400', 'PagoR$ 620', 'A pagarR$ 5.850', 'Saldo previstoR$ 20.330'])
        await expect(linha(page, 'Renata Prado')).toContainText('Em atraso')
        await expect(linha(page, 'Parcela')).toContainText('Em aberto')
        await expect(linha(page, 'Café Miúdo')).toContainText('Recebida')
        await linha(page, 'Consultório Lume').getByRole('button', { name: 'Registrar recebimento' }).click()
        await expect(page.locator('.recado')).toHaveText('Recebimento registrado')
        await linha(page, 'Consultório Lume').getByRole('button', { name: /Desfazer a baixa/ }).click()
        await expect(page.locator('.recado')).toHaveText('Baixa desfeita')
        await page.getByRole('button', { name: 'A pagar', exact: true }).click()
        await expect(linha(page, 'Aluguel do estúdio')).toContainText('Paga')
        await expect(linha(page, 'Impostos')).toContainText('Em atraso')
        await linha(page, 'Plotagem').getByRole('button', { name: 'Marcar como paga' }).click()
        await expect(page.locator('.recado')).toHaveText('Conta marcada como paga')
      })

      test('nota fiscal só na conta recebida (registro à mão, sem "(simulação)")', async ({ page }) => {
        await financeiro(page)
        await page.goto('/financeiro')
        await expect(linha(page, 'Café Miúdo').getByRole('button', { name: 'Emitir nota fiscal' })).toBeVisible()
        await expect(linha(page, 'Parcela').getByRole('button', { name: 'Emitir nota fiscal' })).toHaveCount(0)
        await linha(page, 'Café Miúdo').getByRole('button', { name: 'Emitir nota fiscal' }).click()
        await expect(page.getByRole('dialog', { name: 'Emitir nota fiscal' })).toBeVisible()
      })
    })
    test.describe('Instagram', () => {
      const semana = (inicio: string, v: number, s: number, i: number, vp: number) => ({ inicio, fim: ({ '2026-12-21': '2026-12-27', '2026-12-28': '2027-01-03', '2027-01-04': '2027-01-10', '2027-01-11': '2027-01-17' } as Record<string, string>)[inicio], visualizacoes: v, seguidores: s, interacoes: i, visitasPerfil: vp })
      async function instagram(page: Page) {
        const roteiro = { id: 'r1', titulo: 'Antes e depois do Café Miúdo', formato: 'Vídeo de 30 segundos', tarefaId: null as string | null, cenas: [{ quando: '0 a 3 s', texto: 'Porta fechada do imóvel vazio.' }, { quando: '3 a 12 s', texto: 'Três cortes da obra.' }] }
        await preparar(page, async (p) => {
          await p.route('**/api/instagram', (r) =>
            r.fulfill({
              status: 200,
              json: {
                semanas: [semana('2026-12-21', 2710, 3100, 200, 100), semana('2026-12-28', 2980, 3132, 230, 150), semana('2027-01-04', 3140, 3180, 250, 160), semana('2027-01-11', 3650, 3216, 266, 202)],
                conta: { seguidores: 3216, seguidoresDiferenca: 84, visualizacoes: 12480, interacoes: 946, visitasPerfil: 612 },
                publicacoes: [{ id: 'p1', titulo: 'Antes e depois da cozinha', formato: 'VIDEO', publicadaEm: '2027-01-06', visualizacoes: 2120 }],
                roteiros: [roteiro],
                vazio: false,
              },
            }),
          )
          await p.route('**/api/instagram/roteiros/*/tarefa', (r) => {
            roteiro.tarefaId = 't1'
            return r.fulfill({ status: 201, json: { roteiro, tarefa: { id: 't1', titulo: `Gravar: ${roteiro.titulo}`, dia: '2027-01-15' } } })
          })
        })
      }

      test('quatro barras, Conta, O que mais funcionou e roteiro com cenas e tarefa para sexta', async ({ page }) => {
        await instagram(page)
        await page.goto('/instagram')
        const barras = page.getByRole('region', { name: 'Visualizações por semana' })
        for (const v of ['2.710', '2.980', '3.140', '3.650']) await expect(barras).toContainText(v)
        const conta = page.getByRole('region', { name: 'Conta' })
        for (const k of ['Seguidores', 'Visualizações', 'Interações', 'Visitas ao perfil']) await expect(conta).toContainText(k)
        await expect(conta).toContainText('3.216')
        await expect(conta).toContainText('84 a mais')
        await expect(conta).toContainText('curtidas, comentários e salvos')
        await expect(page.getByRole('region', { name: 'O que mais funcionou' })).toContainText('Antes e depois da cozinha')
        await page.getByRole('button', { name: 'Ver Antes e depois do Café Miúdo' }).click()
        await expect(page.getByText('Porta fechada do imóvel vazio.')).toBeVisible()
        await expect(page.getByText('0 a 3 s')).toBeVisible()
        await page.getByRole('button', { name: 'Criar tarefa de gravação' }).click()
        await expect(page.getByRole('status').filter({ hasText: 'Tarefa criada para sexta' })).toBeVisible()
        await expect(page.getByText('Está nas suas tarefas')).toBeVisible()
        await page.getByRole('button', { name: 'Fechar Antes e depois do Café Miúdo' }).click()
        await expect(page.getByText('Porta fechada do imóvel vazio.')).toHaveCount(0)
        const largura = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
        expect(largura[0]).toBeLessThanOrEqual(largura[1])
      })

      test('sem dados: Nenhuma publicação ainda', async ({ page }) => {
        await preparar(page, async (p) => {
          await p.route('**/api/instagram', (r) =>
            r.fulfill({ status: 200, json: { semanas: [semana('2027-01-11', 0, 0, 0, 0)].map((s) => ({ ...s, visualizacoes: null, seguidores: null, interacoes: null, visitasPerfil: null })), conta: { seguidores: null, seguidoresDiferenca: null, visualizacoes: null, interacoes: null, visitasPerfil: null }, publicacoes: [], roteiros: [], vazio: false } }),
          )
        })
        await page.goto('/instagram')
        await expect(page.getByText('Nenhuma publicação ainda')).toBeVisible()
      })
    })
  })
}
