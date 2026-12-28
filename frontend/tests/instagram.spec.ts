import { expect, test, type Page } from '@playwright/test'

const TITULAR = { id: '1', nome: 'Ana', email: 'ana@studio.com', papel: 'TITULAR', escritorio: 'Studio Teste' }
const EQUIPE = { id: '2', nome: 'Bia', email: 'bia@studio.com', papel: 'EQUIPE', escritorio: 'Studio Teste' }
// Quarta-feira 13/01/2027: a semana atual começa na segunda 11/01
const AGORA = new Date(2027, 0, 13, 10, 0, 0)
const INICIOS = ['2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11']

type Num = number | null
type Sem = { visualizacoes: Num; seguidores: Num; interacoes: Num; visitasPerfil: Num }
type Pub = { id: string; titulo: string; formato: string; publicadaEm: string; visualizacoes: number }
type Rot = { id: string; titulo: string; formato: string; cenas: { quando: string; texto: string }[]; tarefaId: string | null }

function somar(l: (Num | undefined)[]): Num {
  const v = l.filter((x): x is number => typeof x === 'number')
  return v.length ? v.reduce((a, b) => a + b, 0) : null
}

function somaDias(iso: string, n: number) {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

async function preparar(
  page: Page,
  inicial: { semanas?: Record<string, Sem>; pubs?: Pub[]; roteiros?: Rot[]; usuario?: typeof TITULAR; falhaGet?: boolean } = {},
) {
  const e = {
    semanas: { ...(inicial.semanas ?? {}) } as Record<string, Sem>,
    pubs: [...(inicial.pubs ?? [])],
    roteiros: (inicial.roteiros ?? []).map((r) => ({ ...r })),
    puts: [] as { inicio: string; corpo: Sem }[],
    postsTarefa: 0,
    ids: 100,
    falhaGet: inicial.falhaGet ?? false,
    naoEncontrado: false,
  }
  await page.clock.setFixedTime(AGORA)
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: inicial.usuario ?? TITULAR }))
  await page.route('**/api/instagram', (route) => {
    if (e.falhaGet) return route.fulfill({ status: 500, json: { erro: 'x' } })
    const semanas = INICIOS.map((inicio) => ({
      inicio,
      fim: somaDias(inicio, 6),
      ...(e.semanas[inicio] ?? { visualizacoes: null, seguidores: null, interacoes: null, visitasPerfil: null }),
    }))
    const comSeg = semanas.filter((s) => s.seguidores !== null)
    const ultimo = comSeg[comSeg.length - 1]?.seguidores ?? null
    const ant = comSeg.length > 1 ? comSeg[comSeg.length - 2].seguidores : null
    const pubs = [...e.pubs].sort((a, b) => b.visualizacoes - a.visualizacoes).slice(0, 3)
    return route.fulfill({
      status: 200,
      json: {
        semanas,
        conta: {
          seguidores: ultimo,
          seguidoresDiferenca: ultimo !== null && ant !== null ? ultimo - ant : null,
          visualizacoes: somar(semanas.map((s) => s.visualizacoes)),
          interacoes: somar(semanas.map((s) => s.interacoes)),
          visitasPerfil: somar(semanas.map((s) => s.visitasPerfil)),
        },
        publicacoes: pubs,
        roteiros: e.roteiros,
        vazio: Object.keys(e.semanas).length === 0 && e.pubs.length === 0 && e.roteiros.length === 0,
      },
    })
  })
  await page.route('**/api/instagram/semanas/*', (route) => {
    const inicio = route.request().url().split('/').pop()!
    const corpo = route.request().postDataJSON() as Sem
    e.puts.push({ inicio, corpo })
    if (Object.values(corpo).some((v) => typeof v === 'number' && v > 999999999)) {
      return route.fulfill({ status: 400, json: { erro: 'invalido', campos: { visualizacoes: 'Informe um número inteiro de 0 a 999.999.999' } } })
    }
    e.semanas[inicio] = corpo
    return route.fulfill({ status: 200, json: { inicio, ...corpo } })
  })
  await page.route('**/api/instagram/publicacoes', (route) => {
    const c = route.request().postDataJSON()
    if (!String(c.titulo).trim()) {
      return route.fulfill({ status: 400, json: { erro: 'invalido', campos: { titulo: 'Informe o título (até 120 caracteres)' } } })
    }
    e.pubs.push({ id: `p${e.ids++}`, ...c })
    return route.fulfill({ status: 201, json: e.pubs[e.pubs.length - 1] })
  })
  await page.route('**/api/instagram/publicacoes/*', (route) => {
    const id = route.request().url().split('/').pop()
    if (e.naoEncontrado) return route.fulfill({ status: 404, json: { erro: 'publicacao_nao_encontrada' } })
    e.pubs = e.pubs.filter((p) => p.id !== id)
    return route.fulfill({ status: 204 })
  })
  await page.route('**/api/instagram/roteiros', (route) => {
    const c = route.request().postDataJSON()
    if (!c.cenas?.length) {
      return route.fulfill({ status: 400, json: { erro: 'invalido', campos: { cenas: 'Informe de 1 a 12 cenas' } } })
    }
    e.roteiros.unshift({ id: `r${e.ids++}`, tarefaId: null, ...c })
    return route.fulfill({ status: 201, json: e.roteiros[0] })
  })
  await page.route('**/api/instagram/roteiros/*/tarefa', (route) => {
    const id = route.request().url().split('/').slice(-2)[0]
    const r = e.roteiros.find((x) => x.id === id)!
    e.postsTarefa++
    if (r.tarefaId) return route.fulfill({ status: 200, json: { roteiro: r, tarefa: { id: r.tarefaId } } })
    r.tarefaId = `t${e.ids++}`
    return route.fulfill({ status: 201, json: { roteiro: r, tarefa: { id: r.tarefaId, titulo: `Gravar: ${r.titulo}`, dia: '2027-01-15' } } })
  })
  await page.route('**/api/instagram/roteiros/*', (route) => {
    const id = route.request().url().split('/').pop()
    e.roteiros = e.roteiros.filter((r) => r.id !== id)
    return route.fulfill({ status: 204 })
  })
  return e
}

const SEMANAS: Record<string, Sem> = {
  '2026-12-21': { visualizacoes: 1000, seguidores: 2000, interacoes: 50, visitasPerfil: 10 },
  '2026-12-28': { visualizacoes: 2000, seguidores: 2100, interacoes: 70, visitasPerfil: null },
  '2027-01-11': { visualizacoes: 4000, seguidores: 2300, interacoes: null, visitasPerfil: 30 },
}
const PUBS: Pub[] = [
  { id: 'p1', titulo: 'Antes e depois da sala', formato: 'VIDEO', publicadaEm: '2027-01-06', visualizacoes: 3200 },
  { id: 'p2', titulo: 'Carrossel de materiais', formato: 'CARROSSEL', publicadaEm: '2027-01-04', visualizacoes: 1600 },
  { id: 'p3', titulo: 'Obra da semana', formato: 'FOTO', publicadaEm: '2026-12-30', visualizacoes: 800 },
  { id: 'p4', titulo: 'Pouco visto', formato: 'FOTO', publicadaEm: '2026-12-22', visualizacoes: 10 },
]
const ROTEIROS: Rot[] = [
  {
    id: 'r1',
    titulo: 'Tour pela obra',
    formato: 'Vídeo de 30 segundos',
    cenas: [
      { quando: '0 a 5 s', texto: 'Fachada com a luz da manhã' },
      { quando: '5 a 15 s', texto: 'Sala integrada' },
    ],
    tarefaId: null,
  },
]

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 800 }],
  ['celular', { width: 390, height: 780 }],
] as const) {
  test.describe(`Instagram no ${nome}`, () => {
    test.use({ viewport })

    test('C1: barras proporcionais, Conta com soma e diferença, top três', async ({ page }) => {
      await preparar(page, { semanas: SEMANAS, pubs: PUBS, roteiros: ROTEIROS })
      await page.goto('/instagram')
      await expect(page.getByRole('heading', { name: 'Instagram' })).toBeVisible()
      await expect(page.getByText('Últimas quatro semanas, com os números que você informa')).toBeVisible()
      const barras = page.getByRole('region', { name: 'Visualizações por semana' })
      await expect(barras.getByText('21 a 27 dez')).toBeVisible()
      await expect(barras.getByText('28 dez a 3 jan')).toBeVisible()
      await expect(barras.getByText('11 a 17 jan')).toBeVisible()
      await expect(barras.getByText('4.000')).toBeVisible()
      await expect(barras.getByText('-', { exact: true })).toBeVisible() // semana 04/01 sem número
      const alturas = await barras.locator('.ig-barra').evaluateAll((l) => l.map((x) => (x as HTMLElement).style.height))
      expect(alturas).toEqual(['25%', '50%', '0%', '100%'])
      const conta = page.getByRole('region', { name: 'Conta' })
      await expect(conta.getByText('2.300')).toBeVisible()
      await expect(conta.getByText('200 a mais')).toBeVisible()
      await expect(conta.getByText('7.000')).toBeVisible()
      await expect(conta.getByText('120')).toBeVisible()
      await expect(conta.getByText('40')).toBeVisible()
      const top = page.getByRole('region', { name: 'O que mais funcionou' })
      await expect(top.getByText('Vídeo, 6 jan')).toBeVisible()
      await expect(top.getByText('3.200')).toBeVisible()
      await expect(top.getByText('Antes e depois da sala')).toBeVisible()
      await expect(top.getByText('Pouco visto')).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Informar números da semana' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Informar publicação' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Novo roteiro' })).toBeVisible()
    })

    test('C2: sem nada, só a explicação de como começar', async ({ page }) => {
      await preparar(page)
      await page.goto('/instagram')
      await expect(page.getByText('Informe os números da semana, as publicações e os roteiros nos botões abaixo')).toBeVisible()
      await expect(page.getByText('Visualizações por semana')).toHaveCount(0)
      await expect(page.getByRole('region', { name: 'Conta' })).toHaveCount(0)
      await expect(page.locator('.ig-barra')).toHaveCount(0)
    })

    test('painéis sem dado dizem o que falta', async ({ page }) => {
      await preparar(page, { semanas: { '2027-01-11': { visualizacoes: 10, seguidores: null, interacoes: null, visitasPerfil: null } } })
      await page.goto('/instagram')
      await expect(page.getByText('Nenhuma publicação ainda')).toBeVisible()
      await expect(page.getByText('Nenhum roteiro ainda')).toBeVisible()
    })

    test('erro ao carregar mostra a mensagem geral', async ({ page }) => {
      await preparar(page, { falhaGet: true })
      await page.goto('/instagram')
      await expect(page.getByRole('alert')).toHaveText('Algo deu errado. Tente de novo')
    })

    test('C3: informa semana, corrige e reabre preenchida; C5: erro no campo', async ({ page }) => {
      const e = await preparar(page)
      await page.goto('/instagram')
      await page.getByRole('button', { name: 'Informar números da semana' }).click()
      const j = page.getByRole('dialog', { name: 'Informar números da semana' })
      await expect(j.getByLabel('Semana')).toHaveValue('2027-01-11')
      await j.getByRole('button', { name: 'Salvar' }).click()
      await expect(j.getByText('Informe ao menos um número')).toBeVisible()
      await j.getByLabel('Visualizações').fill('-3')
      await j.getByRole('button', { name: 'Salvar' }).click()
      await expect(j.getByText('Informe um número inteiro de 0 a 999.999.999')).toBeVisible()
      await j.getByLabel('Visualizações').fill('1500')
      await j.getByLabel('Seguidores').fill('900')
      await j.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Salvo' })).toBeVisible()
      expect(e.puts[0]).toEqual({
        inicio: '2027-01-11',
        corpo: { visualizacoes: 1500, seguidores: 900, interacoes: null, visitasPerfil: null },
      })
      await expect(page.getByRole('region', { name: 'Visualizações por semana' }).getByText('1.500')).toBeVisible()
      await page.getByRole('button', { name: 'Informar números da semana' }).click()
      const j2 = page.getByRole('dialog', { name: 'Informar números da semana' })
      await expect(j2.getByLabel('Visualizações')).toHaveValue('1500')
      await j2.getByLabel('Visualizações').fill('1800')
      await j2.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByRole('region', { name: 'Visualizações por semana' }).getByText('1.800')).toBeVisible()
      expect(e.puts).toHaveLength(2)
    })

    test('C3: informa publicação e ela entra em O que mais funcionou; apagar pede confirmação', async ({ page }) => {
      const e = await preparar(page, { semanas: SEMANAS })
      await page.goto('/instagram')
      await page.getByRole('button', { name: 'Informar publicação' }).click()
      const j = page.getByRole('dialog', { name: 'Informar publicação' })
      await j.getByRole('button', { name: 'Salvar' }).click()
      await expect(j.getByText('Informe um número inteiro de 0 a 999.999.999')).toBeVisible()
      await j.getByLabel('Visualizações').fill('500')
      await j.getByRole('button', { name: 'Salvar' }).click()
      await expect(j.getByText('Informe o título (até 120 caracteres)')).toBeVisible()
      await j.getByLabel('Título').fill('Vídeo novo')
      await j.getByLabel('Formato').selectOption('CARROSSEL')
      await j.getByLabel('Data').fill('2027-01-12')
      await j.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Salvo' })).toBeVisible()
      const top = page.getByRole('region', { name: 'O que mais funcionou' })
      await expect(top.getByText('Vídeo novo')).toBeVisible()
      await expect(top.getByText('Carrossel, 12 jan')).toBeVisible()
      expect(e.pubs[0]).toMatchObject({ titulo: 'Vídeo novo', formato: 'CARROSSEL', publicadaEm: '2027-01-12', visualizacoes: 500 })
      // C6: apagar exige confirmação
      await top.getByRole('button', { name: 'Apagar Vídeo novo' }).click()
      const c = page.getByRole('dialog', { name: 'Apagar publicação' })
      await c.getByRole('button', { name: 'Cancelar' }).click()
      await expect(top.getByText('Vídeo novo')).toBeVisible()
      await top.getByRole('button', { name: 'Apagar Vídeo novo' }).click()
      await page.getByRole('dialog', { name: 'Apagar publicação' }).getByRole('button', { name: 'Apagar' }).click()
      await expect(top.getByText('Vídeo novo')).toHaveCount(0)
    })

    test('C3 e C5: roteiro com cenas, limite de 12 e erro de cenas', async ({ page }) => {
      const e = await preparar(page, { semanas: SEMANAS })
      await page.goto('/instagram')
      await page.getByRole('button', { name: 'Novo roteiro' }).click()
      const j = page.getByRole('dialog', { name: 'Novo roteiro' })
      await j.getByLabel('Título').fill('Bastidores')
      await j.getByLabel('Formato').fill('Vídeo de 30 segundos')
      await j.getByLabel('Tempo da cena 1').fill('0 a 5 s')
      await j.getByLabel('Descrição da cena 1').fill('Abertura')
      for (let i = 0; i < 11; i++) await j.getByRole('button', { name: 'Adicionar cena' }).click()
      await expect(j.getByRole('button', { name: 'Adicionar cena' })).toBeDisabled()
      await expect(j.getByLabel('Tempo da cena 12')).toBeVisible()
      for (let i = 0; i < 11; i++) await j.getByRole('button', { name: 'Remover cena 2' }).click()
      await expect(j.getByLabel('Tempo da cena 2')).toHaveCount(0)
      await j.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Salvo' })).toBeVisible()
      expect(e.roteiros[0]).toMatchObject({ titulo: 'Bastidores', cenas: [{ quando: '0 a 5 s', texto: 'Abertura' }] })
      await expect(page.getByRole('region', { name: 'Roteiros' }).getByText('Bastidores')).toBeVisible()
    })

    test('C4: roteiro abre na tela, cria a tarefa uma vez e mostra Está nas suas tarefas', async ({ page }) => {
      const e = await preparar(page, { semanas: SEMANAS, roteiros: ROTEIROS })
      await page.goto('/instagram')
      const rot = page.getByRole('region', { name: 'Roteiros' })
      await expect(rot.getByText('Tour pela obra')).toBeVisible()
      await expect(rot.getByText('Fachada com a luz da manhã')).toHaveCount(0)
      await rot.getByRole('button', { name: 'Ver Tour pela obra' }).click()
      await expect(rot.getByText('Fachada com a luz da manhã')).toBeVisible()
      await expect(rot.getByText('5 a 15 s')).toBeVisible()
      await expect(rot.getByRole('button', { name: 'Fechar Tour pela obra' })).toBeVisible()
      await rot.getByRole('button', { name: 'Criar tarefa de gravação' }).click()
      await expect(rot.getByText('Está nas suas tarefas')).toBeVisible()
      await expect(rot.getByRole('button', { name: 'Criar tarefa de gravação' })).toHaveCount(0)
      expect(e.postsTarefa).toBe(1)
      await page.reload()
      await rot.getByRole('button', { name: 'Ver Tour pela obra' }).click()
      await expect(rot.getByText('Está nas suas tarefas')).toBeVisible()
      expect(e.postsTarefa).toBe(1)
    })

    test('apagar roteiro pede confirmação', async ({ page }) => {
      await preparar(page, { semanas: SEMANAS, roteiros: ROTEIROS })
      await page.goto('/instagram')
      const rot = page.getByRole('region', { name: 'Roteiros' })
      await rot.getByRole('button', { name: 'Ver Tour pela obra' }).click()
      await rot.getByRole('button', { name: 'Apagar roteiro' }).click()
      await expect(page.getByRole('dialog', { name: 'Apagar roteiro' })).toContainText('A tarefa já criada continua em Tarefas')
      await page.getByRole('dialog', { name: 'Apagar roteiro' }).getByRole('button', { name: 'Apagar' }).click()
      await expect(page.getByText('Nenhum roteiro ainda')).toBeVisible()
    })

    test('404 ao apagar mostra Item não encontrado', async ({ page }) => {
      const e = await preparar(page, { semanas: SEMANAS, pubs: PUBS })
      await page.goto('/instagram')
      e.naoEncontrado = true
      await page.getByRole('button', { name: 'Apagar Obra da semana' }).click()
      await page.getByRole('dialog', { name: 'Apagar publicação' }).getByRole('button', { name: 'Apagar' }).click()
      await expect(page.getByRole('alert')).toHaveText('Item não encontrado')
    })

    test('C6: a equipe não tem acesso à área', async ({ page }) => {
      await preparar(page, { usuario: EQUIPE })
      await page.goto('/instagram')
      await expect(page.getByText('Você não tem acesso a esta área')).toBeVisible()
    })
  })
}

test.describe('C7: celular', () => {
  test.use({ viewport: { width: 390, height: 780 } })

  test('coluna única, sem rolagem lateral e botões ao alcance', async ({ page }) => {
    await preparar(page, { semanas: SEMANAS, pubs: PUBS, roteiros: ROTEIROS })
    await page.goto('/instagram')
    await expect(page.getByRole('region', { name: 'Conta' })).toBeVisible()
    const rolagem = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(rolagem).toBeLessThanOrEqual(0)
    const barras = await page.getByRole('region', { name: 'Visualizações por semana' }).boundingBox()
    const conta = await page.getByRole('region', { name: 'Conta' }).boundingBox()
    expect(conta!.y).toBeGreaterThan(barras!.y + barras!.height - 1)
    expect(Math.abs(conta!.x - barras!.x)).toBeLessThan(2)
    for (const nome of ['Informar números da semana', 'Informar publicação', 'Novo roteiro']) {
      const b = await page.getByRole('button', { name: nome }).boundingBox()
      expect(b!.height).toBeGreaterThanOrEqual(44)
      expect(b!.x + b!.width).toBeLessThanOrEqual(390)
    }
    const ultimas = await page.locator('.ig-barra-item').evaluateAll((l) => l.map((x) => x.getBoundingClientRect().right))
    expect(Math.max(...ultimas)).toBeLessThanOrEqual(390)
  })
})
