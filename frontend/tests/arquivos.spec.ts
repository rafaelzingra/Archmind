import { expect, test, type Page } from '@playwright/test'

const TITULAR = { id: '1', nome: 'Ana', email: 'ana@studio.com', papel: 'TITULAR', escritorio: 'Studio Teste' }
const MARIA = { id: 'c1', nome: 'Maria Souza', email: 'maria@x.com', telefone: '11 99999-0000' }
const PROJETO = {
  id: 'p1', nome: 'Casa Alfa', prazo: '2027-03-10', areaM2: 120.5, etapa: 'BRIEFING',
  cliente: MARIA,
  tipo: null,
  local: null,
  marcoRotulo: 'Entrega',
  planta: null,
}
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

function versao(numero: number, nome = 'Ana', criadoEm = '2026-12-20T13:05:00Z', tamanho = 2_400_000, abre = true) {
  return { numero, tamanho, enviadoPor: { id: '1', nome }, criadoEm, abreNaTela: abre }
}

function arquivo(id: string, nome: string, versoes: ReturnType<typeof versao>[]) {
  return { id, nome, versaoAtual: versoes[0].numero, versoes }
}

const PLANTA = arquivo('a1', 'Planta baixa.pdf', [
  versao(3, 'Bia', '2026-12-22T17:30:00Z'),
  versao(2, 'Ana', '2026-12-21T12:00:00Z'),
  versao(1, 'Ana', '2026-12-20T13:05:00Z'),
])
const FACHADA = arquivo('a2', 'Fachada.png', [versao(1, 'Ana', '2026-12-19T10:00:00Z', 840_000)])
const MODELO = arquivo('a3', 'Modelo.dwg', [versao(1, 'Bia', '2026-12-18T09:15:00Z', 12_300_000, false)])

async function preparar(page: Page, lista: () => unknown | { status: number; json: unknown }) {
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: TITULAR }))
  await page.route('**/api/projetos/p1', (route) => route.fulfill({ status: 200, json: PROJETO }))
  await page.route('**/api/projetos/p1/arquivos', (route) => {
    if (route.request().method() !== 'GET') return route.fallback()
    return route.fulfill({ status: 200, json: lista() })
  })
}

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 800 }],
  ['celular', { width: 390, height: 800 }],
] as const) {
  test.describe(`aba Arquivos no ${nome}`, () => {
    test.use({ viewport })

    test('abas: Visão geral é a inicial e Arquivos troca o conteúdo', async ({ page }) => {
      await preparar(page, () => [])
      await page.goto('/projetos/p1')
      await expect(page.getByRole('tab', { name: 'Visão geral' })).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByRole('heading', { name: 'Cliente' })).toBeVisible()
      await page.getByRole('tab', { name: 'Arquivos' }).click()
      await expect(page.getByRole('tab', { name: 'Arquivos' })).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByRole('heading', { name: 'Cliente' })).toHaveCount(0)
      await expect(page.getByText('Nenhum arquivo ainda')).toBeVisible()
      await page.getByRole('tab', { name: 'Visão geral' }).click()
      await expect(page.getByRole('heading', { name: 'Cliente' })).toBeVisible()
    })

    test('vazio e carregando', async ({ page }) => {
      await preparar(page, () => [])
      await page.goto('/projetos/p1?aba=arquivos')
      await expect(page.getByText('Nenhum arquivo ainda')).toBeVisible()
      await expect(page.getByText('Carregando...')).toHaveCount(0)
    })

    test('lista com versão atual, histórico e sem rolagem horizontal', async ({ page }) => {
      await preparar(page, () => [PLANTA, FACHADA, MODELO])
      await page.goto('/projetos/p1?aba=arquivos')
      const itens = page.getByRole('list', { name: 'Lista de arquivos' }).getByRole('listitem')
      await expect(itens.filter({ hasText: 'Planta baixa.pdf' })).toContainText('v3 · atual')
      await expect(itens.filter({ hasText: 'Planta baixa.pdf' })).toContainText('Bia')
      await expect(itens.filter({ hasText: 'Planta baixa.pdf' })).toContainText('2,3 MB')
      await expect(itens.filter({ hasText: 'Fachada.png' })).toContainText('v1 · atual')
      await expect(itens.filter({ hasText: 'Fachada.png' })).toContainText('820 KB')
      await expect(page.getByRole('list', { name: /Versões de/ })).toHaveCount(0)
      await page.getByRole('button', { name: 'Histórico (3)' }).click()
      const versoes = page.getByRole('list', { name: 'Versões de Planta baixa.pdf' }).getByRole('listitem')
      await expect(versoes).toHaveCount(3)
      await expect(versoes.nth(0)).toContainText('v3 · atual')
      await expect(versoes.nth(2)).toContainText('v1')
      await expect(versoes.nth(2)).not.toContainText('atual')
      await expect(versoes.nth(2).getByRole('button', { name: /Abrir/ })).toBeVisible()
      await expect(versoes.nth(2).getByRole('button', { name: /Baixar/ })).toBeVisible()
      const largura = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
      expect(largura[0]).toBeLessThanOrEqual(largura[1])
    })

    test('abre PDF e imagem na página; DWG só baixa', async ({ page }) => {
      await preparar(page, () => [PLANTA, FACHADA, MODELO])
      const pedidos: string[] = []
      await page.route('**/api/projetos/p1/arquivos/*/versoes/*/link*', (route) => {
        const [, , , , , arq, , num] = new URL(route.request().url()).pathname.split('/')
        pedidos.push(`${arq}/${num}`)
        const ext = arq === 'a1' ? 'pdf' : arq === 'a2' ? 'png' : 'dwg'
        return route.fulfill({
          status: 200,
          json: {
            url: `/armazenamento/${arq}-${num}.${ext}`,
            expiraEm: '2030-01-01T00:00:00Z',
            abreNaTela: ext !== 'dwg',
          },
        })
      })
      await page.route('**/armazenamento/*.png', (route) =>
        route.fulfill({ status: 200, body: PNG, contentType: 'image/png' }),
      )
      await page.route('**/armazenamento/*.pdf', (route) =>
        route.fulfill({ status: 200, body: '%PDF-1.4', contentType: 'application/pdf' }),
      )
      await page.route('**/armazenamento/*.dwg', (route) =>
        route.fulfill({
          status: 200,
          body: 'dwg',
          headers: {
            'content-type': 'application/octet-stream',
            'content-disposition': "attachment; filename*=UTF-8''Modelo.dwg",
          },
        }),
      )
      await page.goto('/projetos/p1?aba=arquivos')
      expect(pedidos).toEqual([]) // o link nunca é pedido antes do clique

      await page.getByRole('button', { name: 'Abrir Planta baixa.pdf versão 3' }).click()
      const janela = page.getByRole('dialog', { name: 'Planta baixa.pdf · v3' })
      await expect(janela).toContainText('Versão 3')
      await expect(janela.locator('iframe')).toHaveAttribute('src', '/armazenamento/a1-3.pdf')
      await expect(janela.getByRole('button', { name: 'Baixar' })).toBeVisible()
      await janela.getByRole('button', { name: 'Fechar' }).first().click()
      await expect(janela).toHaveCount(0)

      await page.getByRole('button', { name: 'Abrir Fachada.png versão 1' }).click()
      const imagem = page.getByRole('dialog', { name: 'Fachada.png · v1' })
      await expect(imagem.locator('img')).toHaveAttribute('src', '/armazenamento/a2-1.png')
      await expect(imagem.locator('iframe')).toHaveCount(0)
      await page.keyboard.press('Escape')
      await expect(imagem).toHaveCount(0)

      // sem prévia: a janela mostra só nome, versão e Baixar, sem pedir link para a prévia
      await page.getByRole('button', { name: 'Abrir Modelo.dwg versão 1' }).click()
      const dwg = page.getByRole('dialog', { name: 'Modelo.dwg · v1' })
      await expect(dwg).toContainText('Versão 1')
      await expect(dwg.locator('iframe, img')).toHaveCount(0)
      expect(pedidos).toEqual(['a1/3', 'a2/1'])
      const baixando = page.waitForEvent('download')
      await dwg.getByRole('button', { name: 'Baixar' }).click()
      expect((await baixando).suggestedFilename()).toBe('Modelo.dwg')
      expect(pedidos).toEqual(['a1/3', 'a2/1', 'a3/1'])
    })

    test('C5: Usar como planta só em PNG e JPG, e Remover planta volta ao desenho', async ({ page }) => {
      let atual: Record<string, unknown> = PROJETO
      const JPG = arquivo('a4', 'Foto.JPG', [versao(1)])
      await preparar(page, () => [PLANTA, FACHADA, MODELO, JPG])
      await page.route('**/api/projetos/p1', (route) => {
        if (route.request().method() === 'PUT') {
          const { plantaArquivoId } = route.request().postDataJSON()
          atual = {
            ...PROJETO,
            planta: plantaArquivoId ? { arquivoId: plantaArquivoId, versao: 1, nome: 'Fachada.png' } : null,
          }
        }
        return route.fulfill({ status: 200, json: atual })
      })
      await page.route('**/api/projetos/p1/arquivos/a2/versoes/1/link*', (route) =>
        route.fulfill({ status: 200, json: { url: '/armazenamento/f.png', abreNaTela: true } }),
      )
      await page.route('**/armazenamento/f.png', (route) =>
        route.fulfill({ status: 200, body: PNG, contentType: 'image/png' }),
      )
      await page.goto('/projetos/p1?aba=arquivos')
      await expect(page.getByRole('button', { name: /como planta/ })).toHaveCount(2)
      await expect(page.getByRole('button', { name: 'Usar Planta baixa.pdf como planta' })).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Usar Modelo.dwg como planta' })).toHaveCount(0)
      const cab = page.getByRole('region', { name: 'Dados do projeto' })
      await expect(cab.getByRole('img', { name: 'Desenho de planta' })).toBeVisible()
      await page.getByRole('button', { name: 'Usar Fachada.png como planta' }).click()
      await expect(cab.getByRole('img', { name: 'Planta de Fachada.png' })).toBeVisible()
      await page.getByRole('button', { name: 'Remover planta Fachada.png' }).click()
      await expect(cab.getByRole('img', { name: 'Desenho de planta' })).toBeVisible()
      await expect(page.getByText('Fachada.png', { exact: true })).toBeVisible()
    })

    test('Baixar de PDF e imagem pede o link com baixar=true e baixa com o nome original', async ({ page }) => {
      await preparar(page, () => [PLANTA, FACHADA])
      const pedidos: string[] = []
      await page.route('**/api/projetos/p1/arquivos/*/versoes/*/link*', (route) => {
        const u = new URL(route.request().url())
        pedidos.push(u.pathname.split('/')[5] + u.search)
        const nome = u.pathname.includes('/a1/') ? 'Planta baixa.pdf' : 'Fachada.png'
        return route.fulfill({
          status: 200,
          json: {
            url: `/armazenamento/baixa/${encodeURIComponent(nome)}`,
            expiraEm: '2030-01-01T00:00:00Z',
            abreNaTela: true,
          },
        })
      })
      await page.route('**/armazenamento/baixa/*', (route) =>
        route.fulfill({
          status: 200,
          body: 'x',
          headers: {
            'content-type': 'application/octet-stream',
            'content-disposition': `attachment; filename*=UTF-8''${new URL(route.request().url()).pathname.split('/').pop()}`,
          },
        }),
      )
      await page.goto('/projetos/p1?aba=arquivos')
      const pdf = page.waitForEvent('download')
      await page.getByRole('button', { name: 'Baixar Planta baixa.pdf versão 3' }).click()
      expect((await pdf).suggestedFilename()).toBe('Planta baixa.pdf')
      const img = page.waitForEvent('download')
      await page.getByRole('button', { name: 'Baixar Fachada.png versão 1' }).click()
      expect((await img).suggestedFilename()).toBe('Fachada.png')
      expect(pedidos).toEqual(['a1?baixar=true', 'a2?baixar=true'])
      await expect(page.locator('iframe, img')).toHaveCount(0)
    })

    test('envio com erro por arquivo: os demais seguem', async ({ page }) => {
      await preparar(page, () => [])
      const enviados: string[] = []
      await page.route('**/api/projetos/p1/arquivos', (route) => {
        if (route.request().method() !== 'POST') return route.fallback()
        const corpo = route.request().postData() ?? ''
        const nome = /filename="([^"]+)"/.exec(corpo)?.[1] ?? ''
        enviados.push(nome)
        if (nome === 'grande.pdf') return route.fulfill({ status: 413, json: { erro: 'arquivo_grande' } })
        if (nome === 'zero-no-servidor.pdf') return route.fulfill({ status: 400, json: { erro: 'arquivo_vazio' } })
        if (nome === 'quebra.pdf') return route.fulfill({ status: 500, json: {} })
        return route.fulfill({ status: 201, json: arquivo('a9', nome, [versao(1)]) })
      })
      await page.goto('/projetos/p1?aba=arquivos')
      await page.locator('input[type=file]').setInputFiles([
        { name: 'grande.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') },
        { name: 'vazio.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(0) },
        { name: 'zero-no-servidor.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') },
        { name: 'quebra.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') },
        { name: 'ok.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') },
      ])
      const erros = page.getByRole('alert')
      await expect(erros).toContainText('grande.pdf: Arquivo maior que 50 MB')
      await expect(erros).toContainText('vazio.pdf: Arquivo vazio')
      await expect(erros).toContainText('zero-no-servidor.pdf: Arquivo vazio')
      await expect(erros).toContainText('quebra.pdf: Algo deu errado. Tente de novo')
      await expect(erros).not.toContainText('ok.pdf')
      // o arquivo vazio nem sai do navegador; o resto segue na ordem escolhida
      expect(enviados).toEqual(['grande.pdf', 'zero-no-servidor.pdf', 'quebra.pdf', 'ok.pdf'])
    })

    test('arrastar e soltar envia o arquivo', async ({ page }) => {
      await preparar(page, () => [])
      const enviados: string[] = []
      await page.route('**/api/projetos/p1/arquivos', (route) => {
        if (route.request().method() !== 'POST') return route.fallback()
        enviados.push(/filename="([^"]+)"/.exec(route.request().postData() ?? '')?.[1] ?? '')
        return route.fulfill({ status: 201, json: arquivo('a9', 'solto.png', [versao(1)]) })
      })
      await page.goto('/projetos/p1?aba=arquivos')
      const dt = await page.evaluateHandle(() => {
        const d = new DataTransfer()
        d.items.add(new File(['x'], 'solto.png', { type: 'image/png' }))
        return d
      })
      await page.locator('.envio').dispatchEvent('drop', { dataTransfer: dt })
      await expect.poll(() => enviados).toEqual(['solto.png'])
    })

    test('falha do servidor na primeira carga mostra a mensagem geral', async ({ page }) => {
      await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: TITULAR }))
      await page.route('**/api/projetos/p1', (route) => route.fulfill({ status: 200, json: PROJETO }))
      await page.route('**/api/projetos/p1/arquivos', (route) => route.fulfill({ status: 500, json: {} }))
      await page.goto('/projetos/p1?aba=arquivos')
      await expect(page.getByRole('alert')).toHaveText('Algo deu errado. Tente de novo')
    })
  })
}

test.describe('atualização automática', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('a lista muda sozinha a cada 5 segundos, sem recarregar', async ({ page }) => {
    await page.clock.install()
    let atual: unknown[] = [FACHADA]
    let chamadas = 0
    await preparar(page, () => {
      chamadas++
      return atual
    })
    await page.goto('/projetos/p1?aba=arquivos')
    await expect(page.getByText('Fachada.png')).toBeVisible()
    await expect(page.getByText('Planta baixa.pdf')).toHaveCount(0)
    const antes = chamadas
    atual = [PLANTA, FACHADA]
    await page.clock.runFor(4000)
    expect(chamadas).toBe(antes)
    await page.clock.runFor(1500)
    await expect(page.getByText('Planta baixa.pdf')).toBeVisible()
    await expect(page.getByText('v3 · atual')).toBeVisible()
    atual = [arquivo('a1', 'Planta baixa.pdf', [versao(4, 'Ana', '2026-12-23T10:00:00Z'), ...PLANTA.versoes]), FACHADA]
    await page.clock.runFor(5000)
    await expect(page.getByText('v4 · atual')).toBeVisible()
  })

  test('aba escondida não consulta; ao voltar atualiza na hora', async ({ page }) => {
    await page.clock.install()
    let atual: unknown[] = []
    let chamadas = 0
    await preparar(page, () => {
      chamadas++
      return atual
    })
    await page.goto('/projetos/p1?aba=arquivos')
    await expect(page.getByText('Nenhum arquivo ainda')).toBeVisible()
    const esconder = (escondida: boolean) =>
      page.evaluate((h) => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => h })
        document.dispatchEvent(new Event('visibilitychange'))
      }, escondida)

    await esconder(true)
    const antes = chamadas
    await page.clock.runFor(30000)
    expect(chamadas).toBe(antes)

    atual = [FACHADA]
    await esconder(false)
    await expect(page.getByText('Fachada.png')).toBeVisible()
    expect(chamadas).toBe(antes + 1)
    // a consulta periódica volta
    atual = [FACHADA, MODELO]
    await page.clock.runFor(5500)
    await expect(page.getByText('Modelo.dwg')).toBeVisible()
  })

  test('falha isolada não mostra erro e a seguinte corrige; duas seguidas mostram', async ({ page }) => {
    await page.clock.install()
    let modo: 'ok' | 'falha' = 'ok'
    await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: TITULAR }))
    await page.route('**/api/projetos/p1', (route) => route.fulfill({ status: 200, json: PROJETO }))
    let atual: unknown[] = [FACHADA]
    await page.route('**/api/projetos/p1/arquivos', (route) =>
      modo === 'falha' ? route.abort() : route.fulfill({ status: 200, json: atual }),
    )
    await page.goto('/projetos/p1?aba=arquivos')
    await expect(page.getByText('Fachada.png')).toBeVisible()

    modo = 'falha'
    await page.clock.runFor(5000)
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(page.getByText('Fachada.png')).toBeVisible()

    modo = 'ok'
    atual = [FACHADA, MODELO]
    await page.clock.runFor(5000)
    await expect(page.getByText('Modelo.dwg')).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)

    modo = 'falha'
    await page.clock.runFor(5000)
    await page.clock.runFor(5000)
    await expect(page.getByRole('alert')).toHaveText('Algo deu errado. Tente de novo')
    modo = 'ok'
    await page.clock.runFor(5000)
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('resposta velha não sobrescreve a mais nova', async ({ page }) => {
    await page.clock.install()
    await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: TITULAR }))
    await page.route('**/api/projetos/p1', (route) => route.fulfill({ status: 200, json: PROJETO }))
    let n = 0
    const liberar: Array<() => void> = []
    await page.route('**/api/projetos/p1/arquivos', async (route) => {
      n++
      if (n === 1) {
        // a primeira resposta demora e chega depois da segunda
        await new Promise<void>((r) => liberar.push(r))
        return route.fulfill({ status: 200, json: [FACHADA] })
      }
      return route.fulfill({ status: 200, json: [PLANTA] })
    })
    await page.goto('/projetos/p1?aba=arquivos')
    await page.clock.runFor(5000)
    await expect(page.getByText('Planta baixa.pdf')).toBeVisible()
    liberar[0]()
    await page.waitForTimeout(300)
    await expect(page.getByText('Planta baixa.pdf')).toBeVisible()
    await expect(page.getByText('Fachada.png')).toHaveCount(0)
  })

  test('depois de enviar, a lista é atualizada na hora', async ({ page }) => {
    await page.clock.install()
    let atual: unknown[] = []
    await preparar(page, () => atual)
    await page.route('**/api/projetos/p1/arquivos', (route) => {
      if (route.request().method() !== 'POST') return route.fallback()
      atual = [FACHADA]
      return route.fulfill({ status: 201, json: FACHADA })
    })
    await page.goto('/projetos/p1?aba=arquivos')
    await expect(page.getByText('Nenhum arquivo ainda')).toBeVisible()
    await page.locator('input[type=file]').setInputFiles({ name: 'Fachada.png', mimeType: 'image/png', buffer: PNG })
    await expect(page.getByText('Fachada.png')).toBeVisible()
  })
})
