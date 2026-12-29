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
    })

    // Linhas ainda não conferidas. Cada task troca o fixme por teste ativo.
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
      test.fixme('linhas de Cotações (T004)', async () => {})
    })
    test.describe('Projetos', () => {
      test.fixme('linhas de Projetos (T004)', async () => {})
    })
    test.describe('Financeiro', () => {
      test.fixme('linhas do Financeiro (T004)', async () => {})
    })
    test.describe('Instagram', () => {
      test.fixme('linhas do Instagram (T005)', async () => {})
    })
  })
}
