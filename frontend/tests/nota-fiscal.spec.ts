import { expect, test, type Page } from '@playwright/test'
import { closeSync, openSync, ftruncateSync } from 'node:fs'

const TITULAR = { id: '1', nome: 'Ana', email: 'ana@studio.com', papel: 'TITULAR', escritorio: 'Studio Teste' }
const AGORA = new Date(2027, 0, 12, 10, 0, 0)

type Nota = { numero: string; registradaEm: string; temPdf: boolean }
type C = {
  id: string
  tipo: 'PAGAR' | 'RECEBER'
  descricao: string
  contraparte: string | null
  nome: string
  valorCentavos: number
  vencimento: string
  baixada: boolean
  projeto: null
  parcela: { numero: number; total: number } | null
  nota: Nota | null
}

function conta(id: string, tipo: C['tipo'], nome: string, descricao: string, reais: number, extra: Partial<C> = {}): C {
  return { id, tipo, descricao, contraparte: nome, nome, valorCentavos: reais * 100, vencimento: '2027-01-10', baixada: false, projeto: null, parcela: null, nota: null, ...extra }
}

const EXEMPLO = [
  conta('r1', 'RECEBER', 'Renata Prado', 'Apartamento 82', 6200, { baixada: true, parcela: { numero: 2, total: 4 } }),
  conta('r2', 'RECEBER', 'Bianca Teles', 'Consultório Lume', 5400),
  conta('r3', 'RECEBER', 'Caio Lins', 'Café Miúdo', 5400, {
    baixada: true,
    nota: { numero: 'NF-2027-15', registradaEm: '2027-01-11T13:00:00Z', temPdf: true },
  }),
  conta('r4', 'RECEBER', 'Dora Alves', 'Sala comercial', 3000, {
    baixada: true,
    nota: { numero: '88', registradaEm: '2027-01-11T13:00:00Z', temPdf: false },
  }),
  conta('p1', 'PAGAR', 'Aluguel', 'Aluguel do estúdio', 620, { baixada: true }),
]

async function preparar(page: Page, inicial: C[] = EXEMPLO) {
  const estado = {
    contas: inicial.map((c) => ({ ...c })),
    posts: [] as string[],
    apagadas: 0,
    falhar: 0,
    status: 0,
    corpoErro: null as unknown,
  }
  await page.clock.setFixedTime(AGORA)
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: TITULAR }))
  await page.route('**/api/projetos', (route) => route.fulfill({ status: 200, json: [] }))
  await page.route('**/api/contas', (route) => route.fulfill({ status: 200, json: estado.contas }))
  await page.route('**/api/contas/*/nota', async (route) => {
    const req = route.request()
    const id = req.url().split('/').slice(-2)[0]
    const c = estado.contas.find((x) => x.id === id)!
    if (estado.status) return route.fulfill({ status: estado.status, json: estado.corpoErro ?? { erro: 'x' } })
    if (req.method() === 'DELETE') {
      c.nota = null
      estado.apagadas++
      return route.fulfill({ status: 204 })
    }
    const bruto = req.postData() ?? ''
    estado.posts.push(bruto)
    if (estado.falhar) {
      estado.falhar--
      return route.fulfill({ status: 500, json: { erro: 'x' } })
    }
    const numero = /name="numero"\r\n\r\n([^\r]*)/.exec(bruto)?.[1] ?? ''
    c.nota = { numero, registradaEm: '2027-01-12T13:00:00Z', temPdf: bruto.includes('name="pdf"') }
    return route.fulfill({ status: 201, json: c.nota })
  })
  await page.route('**/api/contas/*/nota/pdf/link', (route) =>
    route.fulfill({ status: 200, json: { url: '/nota-falsa.pdf' } }),
  )
  await page.context().route('**/nota-falsa.pdf', (route) => route.fulfill({ status: 200, contentType: 'application/pdf', body: '%PDF-1.4' }))
  await page.route('**/api/contas/*', async (route) => {
    const req = route.request()
    const id = req.url().split('/').pop()!
    const c = estado.contas.find((x) => x.id === id)!
    if (estado.status) return route.fulfill({ status: estado.status, json: { erro: 'conta_com_nota' } })
    if (req.method() === 'DELETE') {
      estado.contas = estado.contas.filter((x) => x.id !== id)
      return route.fulfill({ status: 204 })
    }
    c.baixada = req.postDataJSON().baixada
    return route.fulfill({ status: 200, json: c })
  })
  return estado
}

const linha = (page: Page, texto: string) => page.getByRole('listitem').filter({ hasText: texto })
const janela = (page: Page, nome: string) => page.getByRole('dialog', { name: nome })
const PDF = { name: 'nota.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 teste') }

test.describe('nota fiscal no computador', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('C1: só conta a receber baixada e sem nota mostra "Emitir nota fiscal"', async ({ page }) => {
    await preparar(page)
    await page.goto('/financeiro')
    await expect(linha(page, 'Renata Prado').getByRole('button', { name: 'Emitir nota fiscal' })).toBeVisible()
    await expect(linha(page, 'Bianca Teles').getByRole('button', { name: 'Emitir nota fiscal' })).toHaveCount(0)
    await expect(linha(page, 'Caio Lins').getByRole('button', { name: 'Emitir nota fiscal' })).toHaveCount(0)
    await page.getByRole('button', { name: 'A pagar', exact: true }).click()
    await expect(linha(page, 'Aluguel')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Emitir nota fiscal' })).toHaveCount(0)
  })

  test('C1: a janela traz cliente, serviço e valor com Copiar e o aviso de emissão fora', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await preparar(page)
    await page.goto('/financeiro')
    await linha(page, 'Renata Prado').getByRole('button', { name: 'Emitir nota fiscal' }).click()
    const j = janela(page, 'Emitir nota fiscal')
    await expect(j.getByText('O Archmind não emite a nota. Emita no site da prefeitura ou no portal nacional e volte aqui para registrar o número.')).toBeVisible()
    const portal = j.getByRole('link', { name: 'Portal nacional' })
    await expect(portal).toHaveAttribute('href', 'https://www.nfse.gov.br')
    await expect(portal).toHaveAttribute('target', '_blank')
    await expect(j.getByText('Renata Prado')).toBeVisible()
    await expect(j.getByText('Projeto de arquitetura, Apartamento 82, parcela 2 de 4')).toBeVisible()
    await expect(j.getByText('R$ 6.200')).toBeVisible()
    await expect(j.getByRole('button', { name: 'Copiar' })).toHaveCount(3)
    await j.getByRole('button', { name: 'Copiar serviço' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Copiado' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Projeto de arquitetura, Apartamento 82, parcela 2 de 4')
  })

  test('C1: fechar sem registrar não muda nada', async ({ page }) => {
    const estado = await preparar(page)
    await page.goto('/financeiro')
    await linha(page, 'Renata Prado').getByRole('button', { name: 'Emitir nota fiscal' }).click()
    await janela(page, 'Emitir nota fiscal').getByRole('button', { name: 'Fechar' }).click()
    await expect(janela(page, 'Emitir nota fiscal')).toHaveCount(0)
    await expect(linha(page, 'Renata Prado').getByRole('button', { name: 'Emitir nota fiscal' })).toBeVisible()
    expect(estado.posts).toHaveLength(0)
  })

  test('C2: registrar com número grava, avisa e a linha vira "Nota emitida" também ao recarregar', async ({ page }) => {
    const estado = await preparar(page)
    await page.goto('/financeiro')
    await linha(page, 'Renata Prado').getByRole('button', { name: 'Emitir nota fiscal' }).click()
    const j = janela(page, 'Emitir nota fiscal')
    await j.getByLabel('Número da nota').fill('  4521 ')
    await j.getByRole('button', { name: 'Registrar nota' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Nota registrada' })).toBeVisible()
    await expect(j).toHaveCount(0)
    await expect(linha(page, 'Renata Prado').getByRole('button', { name: /Nota emitida/ })).toBeVisible()
    expect(estado.posts[0]).toContain('4521')
    expect(estado.posts[0]).not.toContain('name="pdf"')
    await page.reload()
    await expect(linha(page, 'Renata Prado').getByRole('button', { name: /Nota emitida/ })).toBeVisible()
  })

  test('C2: com PDF, a nota emitida mostra "Abrir PDF" que abre o link em outra aba', async ({ page }) => {
    const estado = await preparar(page)
    await page.goto('/financeiro')
    await linha(page, 'Renata Prado').getByRole('button', { name: 'Emitir nota fiscal' }).click()
    const j = janela(page, 'Emitir nota fiscal')
    await j.getByLabel('Número da nota').fill('77')
    await j.getByLabel('PDF da nota (opcional)').setInputFiles(PDF)
    await j.getByRole('button', { name: 'Registrar nota' }).click()
    await expect(janela(page, 'Emitir nota fiscal')).toHaveCount(0)
    expect(estado.posts[0]).toContain('name="pdf"')
    await linha(page, 'Renata Prado').getByRole('button', { name: /Nota emitida/ }).click()
    const ver = janela(page, 'Nota fiscal')
    await page.evaluate(() => {
      const w = window as unknown as { abertas: unknown[][]; destinos: string[]; fechadas: number }
      w.abertas = []
      w.destinos = []
      w.fechadas = 0
      window.open = (...a: unknown[]) => {
        w.abertas.push(a)
        return {
          opener: 1,
          location: {
            set href(v: string) {
              w.destinos.push(v)
            },
          },
          close() {
            w.fechadas++
          },
        } as unknown as Window
      }
    })
    await ver.getByRole('button', { name: 'Abrir PDF' }).click()
    await expect.poll(() => page.evaluate(() => (window as unknown as { destinos: string[] }).destinos[0])).toBe('/nota-falsa.pdf')
    expect(await page.evaluate(() => (window as unknown as { abertas: unknown[][] }).abertas[0])).toEqual(['', '_blank'])
    expect(await page.evaluate(() => (window as unknown as { fechadas: number }).fechadas)).toBe(0)
  })

  test('Abrir PDF: se o link falha, a aba aberta no clique é fechada e a tela avisa', async ({ page }) => {
    await preparar(page)
    await page.route('**/api/contas/*/nota/pdf/link', (route) => route.fulfill({ status: 500, json: { erro: 'x' } }))
    await page.goto('/financeiro')
    await linha(page, 'Caio Lins').getByRole('button', { name: /Nota emitida/ }).click()
    await page.evaluate(() => {
      const w = window as unknown as { fechadas: number }
      w.fechadas = 0
      window.open = () => ({ opener: 1, close: () => w.fechadas++ }) as unknown as Window
    })
    await janela(page, 'Nota fiscal').getByRole('button', { name: 'Abrir PDF' }).click()
    await expect(janela(page, 'Nota fiscal').getByRole('alert')).toHaveText('Algo deu errado. Tente de novo')
    expect(await page.evaluate(() => (window as unknown as { fechadas: number }).fechadas)).toBe(1)
  })

  test('C2: a janela da nota mostra dados, número e data; sem PDF não há "Abrir PDF"', async ({ page }) => {
    await preparar(page)
    await page.goto('/financeiro')
    await linha(page, 'Dora Alves').getByRole('button', { name: /Nota emitida/ }).click()
    const ver = janela(page, 'Nota fiscal')
    await expect(ver.getByText('Dora Alves')).toBeVisible()
    await expect(ver.getByText('Projeto de arquitetura, Sala comercial')).toBeVisible()
    await expect(ver.getByText('R$ 3.000')).toBeVisible()
    await expect(ver.getByText('88', { exact: true })).toBeVisible()
    await expect(ver.getByText('11/01/2027')).toBeVisible()
    await expect(ver.getByRole('button', { name: 'Abrir PDF' })).toHaveCount(0)
    await expect(ver.getByRole('button', { name: 'Desfazer registro' })).toBeVisible()
  })

  test('C3: número vazio ou longo e arquivo que não é PDF ou grande dão erro no campo e nada é enviado', async ({ page }, testInfo) => {
    const estado = await preparar(page)
    await page.goto('/financeiro')
    await linha(page, 'Renata Prado').getByRole('button', { name: 'Emitir nota fiscal' }).click()
    const j = janela(page, 'Emitir nota fiscal')
    await j.getByRole('button', { name: 'Registrar nota' }).click()
    await expect(j.getByText('Informe o número da nota (até 30 caracteres)')).toBeVisible()
    await j.getByLabel('Número da nota').fill('x'.repeat(31))
    await j.getByRole('button', { name: 'Registrar nota' }).click()
    await expect(j.getByText('Informe o número da nota (até 30 caracteres)')).toBeVisible()
    await j.getByLabel('Número da nota').fill('12')
    await j.getByLabel('PDF da nota (opcional)').setInputFiles({ name: 'nota.txt', mimeType: 'text/plain', buffer: Buffer.from('oi') })
    await j.getByRole('button', { name: 'Registrar nota' }).click()
    await expect(j.getByText('Envie um arquivo PDF')).toBeVisible()
    const grande = testInfo.outputPath('grande.pdf')
    const fd = openSync(grande, 'w')
    ftruncateSync(fd, 50 * 1024 * 1024 + 1)
    closeSync(fd)
    await j.getByLabel('PDF da nota (opcional)').setInputFiles(grande)
    await j.getByRole('button', { name: 'Registrar nota' }).click()
    await expect(j.getByText('O PDF passa do limite')).toBeVisible()
    expect(estado.posts).toHaveLength(0)
    await expect(j).toBeVisible()
  })

  test('falha ao salvar: mensagem geral e a janela continua aberta', async ({ page }) => {
    const estado = await preparar(page)
    estado.falhar = 1
    await page.goto('/financeiro')
    await linha(page, 'Renata Prado').getByRole('button', { name: 'Emitir nota fiscal' }).click()
    const j = janela(page, 'Emitir nota fiscal')
    await j.getByLabel('Número da nota').fill('5')
    await j.getByRole('button', { name: 'Registrar nota' }).click()
    await expect(j.getByRole('alert')).toHaveText('Algo deu errado. Tente de novo')
    await expect(j).toBeVisible()
  })

  test('conta que mudou (409): aviso e a lista recarrega', async ({ page }) => {
    const estado = await preparar(page)
    await page.goto('/financeiro')
    await linha(page, 'Renata Prado').getByRole('button', { name: 'Emitir nota fiscal' }).click()
    const j = janela(page, 'Emitir nota fiscal')
    await j.getByLabel('Número da nota').fill('5')
    estado.status = 409
    await j.getByRole('button', { name: 'Registrar nota' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'A conta mudou. Atualizamos a lista.' })).toBeVisible()
    await expect(j).toHaveCount(0)
  })

  test('C4: desfazer registro pede confirmação, avisa e a linha volta a "Emitir nota fiscal"', async ({ page }) => {
    const estado = await preparar(page)
    await page.goto('/financeiro')
    await linha(page, 'Caio Lins').getByRole('button', { name: /Nota emitida/ }).click()
    const ver = janela(page, 'Nota fiscal')
    page.once('dialog', (d) => d.dismiss())
    await ver.getByRole('button', { name: 'Desfazer registro' }).click()
    expect(estado.apagadas).toBe(0)
    page.once('dialog', (d) => d.accept())
    await ver.getByRole('button', { name: 'Desfazer registro' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Registro da nota desfeito' })).toBeVisible()
    await expect(ver).toHaveCount(0)
    expect(estado.apagadas).toBe(1)
    await expect(linha(page, 'Caio Lins').getByRole('button', { name: 'Emitir nota fiscal' })).toBeVisible()
    await expect(linha(page, 'Caio Lins').getByRole('button', { name: /Desfazer a baixa/ })).toBeVisible()
  })

  test('C4: com nota não há "Desfazer baixa" nem "Excluir"; sem nota há', async ({ page }) => {
    await preparar(page)
    await page.goto('/financeiro')
    const com = linha(page, 'Caio Lins')
    await expect(com.getByRole('button', { name: /Desfazer/ })).toHaveCount(0)
    await expect(com.getByRole('button', { name: /Excluir/ })).toHaveCount(0)
    const sem = linha(page, 'Renata Prado')
    await expect(sem.getByRole('button', { name: /Desfazer a baixa/ })).toBeVisible()
    await expect(sem.getByRole('button', { name: /Excluir/ })).toBeVisible()
  })

  test('C4: servidor recusa (409) desfazer baixa: aviso e lista recarrega', async ({ page }) => {
    const estado = await preparar(page)
    await page.goto('/financeiro')
    estado.status = 409
    await linha(page, 'Renata Prado').getByRole('button', { name: /Desfazer a baixa/ }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'A conta mudou. Atualizamos a lista.' })).toBeVisible()
  })
})

test.describe('nota fiscal no celular', () => {
  test.use({ viewport: { width: 390, height: 800 } })

  async function cabe(page: Page, nome: string) {
    const caixa = await janela(page, nome).boundingBox()
    expect(caixa!.x).toBeGreaterThanOrEqual(0)
    expect(caixa!.x + caixa!.width).toBeLessThanOrEqual(390)
    expect(caixa!.y).toBeGreaterThanOrEqual(0)
    const largura = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
    expect(largura[0]).toBeLessThanOrEqual(largura[1])
  }

  async function alcance(botao: ReturnType<Page['getByRole']>) {
    const c = await botao.boundingBox()
    expect(c!.height).toBeGreaterThanOrEqual(44)
    expect(c!.x).toBeGreaterThanOrEqual(0)
    expect(c!.x + c!.width).toBeLessThanOrEqual(390)
  }

  test('C6: janela de emitir cabe na tela e Copiar e Registrar nota têm tamanho de toque', async ({ page }) => {
    await preparar(page)
    await page.goto('/financeiro')
    const emitir = linha(page, 'Renata Prado').getByRole('button', { name: 'Emitir nota fiscal' })
    await alcance(emitir)
    await emitir.click()
    await cabe(page, 'Emitir nota fiscal')
    const j = janela(page, 'Emitir nota fiscal')
    for (const b of await j.getByRole('button', { name: /^Copiar/ }).all()) await alcance(b.and(page.getByRole('button')))
    await alcance(j.getByRole('button', { name: 'Registrar nota' }))
    await j.getByLabel('Número da nota').fill('9')
    await j.getByRole('button', { name: 'Registrar nota' }).click()
    await expect(linha(page, 'Renata Prado').getByRole('button', { name: /Nota emitida/ })).toBeVisible()
  })

  test('C6: janela da nota cabe na tela e Abrir PDF e Desfazer registro têm tamanho de toque', async ({ page }) => {
    await preparar(page)
    await page.goto('/financeiro')
    const nota = linha(page, 'Caio Lins').getByRole('button', { name: /Nota emitida/ })
    await alcance(nota)
    await nota.click()
    await cabe(page, 'Nota fiscal')
    const j = janela(page, 'Nota fiscal')
    await alcance(j.getByRole('button', { name: 'Abrir PDF' }))
    await alcance(j.getByRole('button', { name: 'Desfazer registro' }))
  })

  test('C6: linhas com nota não estouram a largura', async ({ page }) => {
    await preparar(page)
    await page.goto('/financeiro')
    await expect(linha(page, 'Caio Lins')).toBeVisible()
    const largura = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
    expect(largura[0]).toBeLessThanOrEqual(largura[1])
  })
})
