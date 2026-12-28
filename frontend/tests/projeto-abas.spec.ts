import { expect, test, type Page } from '@playwright/test'

const TITULAR = { id: '1', nome: 'Ana', email: 'ana@studio.com', papel: 'TITULAR', escritorio: 'Studio Teste' }
const EQUIPE = { ...TITULAR, id: '2', nome: 'Bia', papel: 'EQUIPE' }
const MARIA = { id: 'c1', nome: 'Maria Souza', email: 'maria@x.com', telefone: '11 99999-0000' }
const PROJETO = {
  id: 'p1',
  nome: 'Casa Jatobá',
  prazo: '2099-01-29',
  areaM2: 79,
  etapa: 'EXECUTIVO',
  cliente: MARIA,
  tipo: 'Residência',
  local: 'Terreno em aclive',
  marcoRotulo: 'Entrega',
  planta: null,
}

function iso(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
const HOJE = new Date()
const ISO_HOJE = iso(HOJE)
const ISO_41 = iso(new Date(HOJE.getFullYear(), HOJE.getMonth(), HOJE.getDate() + 41))
const MES = ISO_HOJE.slice(0, 7)

const OUTRO = { id: 'p2', nome: 'Outro' }
const DESTE = { id: 'p1', nome: 'Casa Jatobá' }

function tarefa(id: string, titulo: string, projeto: unknown, concluida = false) {
  return { id, titulo, dia: null, concluida, projeto }
}

function compromisso(id: string, titulo: string, dia: string, projeto: unknown, local: string | null = 'Escritório') {
  return { id, titulo, tipo: 'REUNIAO', dia, inicio: '16:00', fim: '17:00', local, projeto }
}

function conta(id: string, descricao: string, vencimento: string, projeto: unknown, extra = {}) {
  return {
    id,
    tipo: 'RECEBER',
    descricao,
    valorCentavos: 150000,
    vencimento,
    baixada: false,
    projeto,
    parcela: null,
    ...extra,
  }
}

type Opcoes = {
  usuario?: typeof TITULAR
  tarefas?: unknown[] | number
  agenda?: unknown[] | number
  contas?: unknown[] | number
}

async function preparar(page: Page, o: Opcoes = {}) {
  const chamadas = { agenda: [] as string[], contas: 0 }
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: o.usuario ?? TITULAR }))
  await page.route('**/api/projetos', (route) => route.fulfill({ status: 200, json: [PROJETO] }))
  await page.route('**/api/projetos/p1', (route) => route.fulfill({ status: 200, json: PROJETO }))
  await page.route('**/api/tarefas', (route) => {
    if (route.request().method() !== 'GET') return route.fallback()
    const t = o.tarefas ?? []
    return typeof t === 'number' ? route.fulfill({ status: t, json: {} }) : route.fulfill({ status: 200, json: t })
  })
  await page.route('**/api/agenda*', (route) => {
    chamadas.agenda.push(new URL(route.request().url()).search)
    const a = o.agenda ?? []
    return typeof a === 'number'
      ? route.fulfill({ status: a, json: {} })
      : route.fulfill({ status: 200, json: { compromissos: a, prazos: [], orcamentos: [] } })
  })
  await page.route('**/api/contas', (route) => {
    chamadas.contas += 1
    const c = o.contas ?? []
    return typeof c === 'number' ? route.fulfill({ status: c, json: {} }) : route.fulfill({ status: 200, json: c })
  })
  return chamadas
}

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 800 }],
  ['celular', { width: 390, height: 800 }],
] as const) {
  test.describe(`abas do projeto no ${nome}`, () => {
    test.use({ viewport })

    test('C6: Visão geral lista só tarefas do projeto, a concluída riscada, e até 5 compromissos dele', async ({ page }) => {
      const dias = Array.from({ length: 7 }, (_, i) => iso(new Date(HOJE.getFullYear(), HOJE.getMonth(), HOJE.getDate() + i)))
      const chamadas = await preparar(page, {
        tarefas: [
          tarefa('t1', 'Escolher piso do banho', DESTE),
          tarefa('t2', 'Tarefa de outro projeto', OUTRO),
          tarefa('t3', 'Já concluída', DESTE, true),
          tarefa('t4', 'Sem projeto', null),
        ],
        agenda: [
          ...dias.map((d, i) => compromisso(`c${i}`, `Reunião ${i}`, d, DESTE, i === 0 ? 'Videochamada' : 'Escritório')),
          compromisso('cx', 'De outro projeto', dias[0], OUTRO),
        ],
      })
      await page.goto('/projetos/p1')
      await expect(page.getByRole('tab', { name: 'Visão geral' })).toHaveAttribute('aria-selected', 'true')
      const tarefas = page.getByRole('region', { name: 'Tarefas' })
      await expect(tarefas.getByRole('listitem')).toHaveCount(2)
      await expect(tarefas.getByText('Já concluída')).toHaveCSS('text-decoration-line', 'line-through')
      await expect(tarefas).toContainText('Escolher piso do banho')
      const comps = page.getByRole('region', { name: 'Próximos compromissos' })
      await expect(comps.getByRole('listitem')).toHaveCount(5)
      await expect(comps.getByRole('listitem').first()).toContainText('Reunião 0')
      await expect(comps.getByRole('listitem').first()).toContainText('16:00 · Videochamada')
      await expect(comps).not.toContainText('De outro projeto')
      await expect(comps.getByRole('listitem').first()).toContainText(/[A-ZÁÉÍÓÚ][a-zçá]+, \d+ de /)
      expect([...new Set(chamadas.agenda)]).toEqual([`?de=${ISO_HOJE}&ate=${ISO_41}`])
    })

    test('C6: marcar a caixa conclui a tarefa ali mesmo', async ({ page }) => {
      await preparar(page, { tarefas: [tarefa('t1', 'Escolher piso do banho', DESTE), tarefa('t5', 'Outra', DESTE)] })
      let corpo: unknown = null
      await page.route('**/api/tarefas/t1', (route) => {
        corpo = route.request().postDataJSON()
        return route.fulfill({ status: 200, json: tarefa('t1', 'Escolher piso do banho', DESTE, true) })
      })
      await page.goto('/projetos/p1')
      await page.getByRole('checkbox', { name: 'Concluir Escolher piso do banho' }).click()
      await expect(page.getByRole('checkbox', { name: 'Concluir Escolher piso do banho' })).toBeChecked()
      await expect(page.getByRole('region', { name: 'Tarefas' }).getByRole('listitem')).toHaveCount(2)
      expect(corpo).toEqual({ concluida: true })
    })

    test('C6: vazios e "Nova tarefa" abre o Novo em Tarefa com o projeto', async ({ page }) => {
      await preparar(page)
      await page.goto('/projetos/p1')
      await expect(page.getByText('Nenhuma tarefa neste projeto')).toBeVisible()
      await expect(page.getByText('Nenhum compromisso próximo')).toBeVisible()
      await page.getByRole('button', { name: 'Nova tarefa' }).click()
      const janela = page.getByRole('dialog', { name: 'Novo' })
      await expect(janela.getByLabel('O que é')).toHaveValue('TAREFA')
      await expect(janela.getByLabel('Projeto')).toHaveValue('p1')
    })

    test('C6: ?aba=resumo abre a Visão geral', async ({ page }) => {
      await preparar(page)
      await page.goto('/projetos/p1?aba=resumo')
      await expect(page.getByRole('tab', { name: 'Visão geral' })).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByRole('region', { name: 'Tarefas' })).toBeVisible()
    })

    test('C7: Financeiro do titular lista só as contas do projeto no mês', async ({ page }) => {
      await preparar(page, {
        contas: [
          conta('k1', 'Parcela 1', `${MES}-28`, DESTE, { parcela: { numero: 1, total: 3 } }),
          conta('k2', 'Outro projeto', `${MES}-10`, { ...OUTRO, cliente: 'X' }),
          conta('k3', 'Mês passado', '2000-01-10', DESTE),
          conta('k4', 'Sem projeto', `${MES}-11`, null),
        ],
      })
      await page.goto('/projetos/p1?aba=financeiro')
      await expect(page.getByRole('tab', { name: 'Financeiro' })).toHaveAttribute('aria-selected', 'true')
      const itens = page.getByRole('region', { name: /Parcelas de/ }).getByRole('listitem')
      await expect(itens).toHaveCount(1)
      await expect(itens.first()).toContainText('Parcela 1 (1/3)')
      await expect(itens.first()).toContainText('Em aberto')
      await expect(itens.first()).toContainText('1.500')
    })

    test('C7: sem contas no mês mostra "Nenhuma parcela"', async ({ page }) => {
      await preparar(page, { contas: [] })
      await page.goto('/projetos/p1?aba=financeiro')
      await expect(page.getByText(/Nenhuma parcela em /)).toBeVisible()
    })

    test('C7: equipe não vê a aba nem chama /api/contas, nem por ?aba=financeiro', async ({ page }) => {
      const chamadas = await preparar(page, { usuario: EQUIPE })
      await page.goto('/projetos/p1?aba=financeiro')
      await expect(page.getByRole('tab', { name: 'Visão geral' })).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByRole('tab', { name: 'Financeiro' })).toHaveCount(0)
      await expect(page.getByRole('region', { name: 'Tarefas' })).toBeVisible()
      expect(chamadas.contas).toBe(0)
    })

    test('C9: falha em cada seção mostra a mensagem e Tentar de novo, sem derrubar a tela', async ({ page }) => {
      let falhar = true
      await preparar(page, { tarefas: 500, agenda: 500, contas: 500 })
      await page.unroute('**/api/tarefas')
      await page.route('**/api/tarefas', (route) =>
        falhar
          ? route.fulfill({ status: 500, json: {} })
          : route.fulfill({ status: 200, json: [tarefa('t1', 'Escolher piso do banho', DESTE)] }),
      )
      await page.goto('/projetos/p1')
      await expect(page.getByRole('heading', { name: 'Casa Jatobá' })).toBeVisible()
      const tarefas = page.getByRole('region', { name: 'Tarefas' })
      const comps = page.getByRole('region', { name: 'Próximos compromissos' })
      await expect(tarefas).toContainText('Não foi possível carregar')
      await expect(comps).toContainText('Não foi possível carregar')
      falhar = false
      await tarefas.getByRole('button', { name: 'Tentar de novo' }).click()
      await expect(tarefas).toContainText('Escolher piso do banho')
      await expect(comps).toContainText('Não foi possível carregar')
      await page.getByRole('tab', { name: 'Financeiro' }).click()
      const fin = page.getByRole('region', { name: /Parcelas de/ })
      await expect(fin).toContainText('Não foi possível carregar')
      await expect(fin.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
    })

    test('C11: sem rolagem lateral da página', async ({ page }) => {
      await preparar(page, { tarefas: [tarefa('t1', 'Escolher piso do banho', DESTE)] })
      await page.goto('/projetos/p1')
      await expect(page.getByRole('region', { name: 'Tarefas' })).toBeVisible()
      const largura = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
      expect(largura[0]).toBeLessThanOrEqual(largura[1])
    })
  })
}
