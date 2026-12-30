import { expect, test, type Page } from '@playwright/test'

const TITULAR = { id: '1', nome: 'Ana', email: 'ana@studio.com', papel: 'TITULAR', escritorio: 'Studio Teste' }
// Quarta-feira 13/01/2027: a semana atual começa na segunda 11/01
const AGORA = new Date(2027, 0, 13, 10, 0, 0)
const INICIOS = ['2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11']
const FIMS: Record<string, string> = { '2026-12-21': '2026-12-27', '2026-12-28': '2027-01-03', '2027-01-04': '2027-01-10', '2027-01-11': '2027-01-17' }

type Situacao = 'NAO_CONFIGURADA' | 'DESCONECTADA' | 'ESCOLHER' | 'CONECTADA' | 'VENCIDA'
type Conexao = {
  situacao: Situacao
  conta: string | null
  atualizadaEm: string | null
  ultimoErro: string | null
  contas: { id: string; nome: string }[]
  faltando?: string[]
}

const DESCONECTADA: Conexao = { situacao: 'DESCONECTADA', conta: null, atualizadaEm: null, ultimoErro: null, contas: [] }
const CONECTADA: Conexao = {
  situacao: 'CONECTADA',
  conta: '@studio.arquitetura',
  // 14:05 em São Paulo
  atualizadaEm: '2027-01-13T17:05:00Z',
  ultimoErro: null,
  contas: [],
}

async function preparar(page: Page, conexao: Conexao, comNumeros = false) {
  const e = {
    conexao,
    posts: [] as { url: string; corpo: unknown }[],
    respostas: {} as Record<string, { status: number; json?: unknown }>,
  }
  await page.clock.setFixedTime(AGORA)
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: TITULAR }))
  await page.route('**/api/instagram', (route) => {
    const semanas = INICIOS.map((inicio, i) => ({
      inicio,
      fim: FIMS[inicio],
      visualizacoes: comNumeros ? [1000, 2000, 3000, 4000][i] : null,
      seguidores: comNumeros && i === 3 ? 2300 : null,
      interacoes: comNumeros ? 50 : null,
      visitasPerfil: comNumeros ? 10 : null,
      fonte: comNumeros ? 'API' : 'MANUAL',
    }))
    return route.fulfill({
      status: 200,
      json: {
        conexao: e.conexao,
        semanas,
        conta: {
          seguidores: comNumeros ? 2300 : null,
          seguidoresDiferenca: null,
          visualizacoes: comNumeros ? 10000 : null,
          interacoes: comNumeros ? 200 : null,
          visitasPerfil: comNumeros ? 40 : null,
        },
        publicacoes: comNumeros
          ? [
              { id: 'p1', titulo: 'Tour pela casa', formato: 'VIDEO', publicadaEm: '2027-01-06', visualizacoes: 3200, fonte: 'API', apagavel: false },
              { id: 'p2', titulo: 'Obra da semana', formato: 'FOTO', publicadaEm: '2027-01-02', visualizacoes: 800, fonte: 'MANUAL', apagavel: true },
            ]
          : [],
        roteiros: [],
        vazio: !comNumeros,
      },
    })
  })
  for (const acao of ['iniciar', 'token', 'escolher', 'atualizar']) {
    await page.route(`**/api/instagram/conexao/${acao}`, (route) => {
      e.posts.push({ url: acao, corpo: route.request().postDataJSON() })
      const r = e.respostas[acao]
      if (r) return route.fulfill({ status: r.status, json: r.json })
      return route.fulfill({ status: 200, json: e.conexao })
    })
  }
  await page.route('**/api/instagram/conexao', (route) => {
    e.posts.push({ url: 'desconectar', corpo: null })
    e.conexao = DESCONECTADA
    return route.fulfill({ status: 204 })
  })
  return e
}

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 800 }],
  ['celular', { width: 390, height: 844 }],
] as const) {
  test.describe(nome, () => {
    test.use({ viewport })

    test('desconectada: botão no cabeçalho, janela com as duas formas e o texto de começar', async ({ page }) => {
      const e = await preparar(page, DESCONECTADA)
      await page.goto('/instagram')
      await expect(page.getByRole('button', { name: 'Conectar Instagram' })).toBeVisible()
      await expect(page.getByText('Ou conecte sua conta do Instagram')).toBeVisible()
      await page.getByRole('button', { name: 'Conectar Instagram' }).click()
      const janela = page.getByRole('dialog', { name: 'Conectar Instagram' })
      await expect(janela.getByRole('button', { name: 'Entrar com o Facebook' })).toBeVisible()
      await expect(janela.getByRole('button', { name: 'Prefiro colar um token' })).toBeVisible()
      expect(e.posts).toEqual([])
      const largura = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(largura).toBeLessThanOrEqual(0)
    })

    test('entrar leva à Meta e a volta mostra "Instagram conectado" com a conta', async ({ page }) => {
      const e = await preparar(page, DESCONECTADA, true)
      e.respostas.iniciar = { status: 200, json: { url: '/instagram?conexao=ok' } }
      await page.goto('/instagram')
      await page.getByRole('button', { name: 'Conectar Instagram' }).click()
      e.conexao = CONECTADA
      await page.getByRole('button', { name: 'Entrar com o Facebook' }).click()
      await expect(page.getByText('Instagram conectado')).toBeVisible()
      await expect(page.getByText('@studio.arquitetura')).toBeVisible()
      await expect(page.getByText('Atualizado em 13 jan, 14:05')).toBeVisible()
      await expect(page.getByText('Últimas quatro semanas da conta conectada')).toBeVisible()
      expect(page.url()).not.toContain('conexao=')
    })

    test('token colado: recusado mostra o motivo e aceito conecta', async ({ page }) => {
      const e = await preparar(page, DESCONECTADA)
      await page.goto('/instagram')
      await page.getByRole('button', { name: 'Conectar Instagram' }).click()
      await page.getByRole('button', { name: 'Prefiro colar um token' }).click()
      e.respostas.token = { status: 422, json: { erro: 'token_invalido', campos: { token: 'A Meta não aceitou este token.' } } }
      await page.getByLabel('Token de acesso').fill('abc')
      await page.getByRole('button', { name: 'Conectar', exact: true }).click()
      await expect(page.getByText('A Meta não aceitou este token.')).toBeVisible()
      e.conexao = CONECTADA
      delete e.respostas.token
      await page.getByRole('button', { name: 'Conectar', exact: true }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(page.getByText('@studio.arquitetura')).toBeVisible()
      expect(e.posts.filter((p) => p.url === 'token')).toHaveLength(2)
    })

    test('token colado com duas contas: a janela segue aberta para escolher', async ({ page }) => {
      const e = await preparar(page, DESCONECTADA)
      await page.goto('/instagram')
      await page.getByRole('button', { name: 'Conectar Instagram' }).click()
      await page.getByRole('button', { name: 'Prefiro colar um token' }).click()
      e.conexao = {
        ...DESCONECTADA,
        situacao: 'ESCOLHER',
        contas: [
          { id: 'ig-1', nome: '@studio.arquitetura' },
          { id: 'ig-2', nome: '@casa.de.praia' },
        ],
      }
      e.respostas.token = { status: 200, json: e.conexao }
      await page.getByLabel('Token de acesso').fill('abc')
      await page.getByRole('button', { name: 'Conectar', exact: true }).click()
      const janela = page.getByRole('dialog', { name: 'Conectar Instagram' })
      await expect(janela.getByRole('button', { name: '@casa.de.praia' })).toBeVisible()
      e.conexao = CONECTADA
      await janela.getByRole('button', { name: '@casa.de.praia' }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(page.getByText('@studio.arquitetura')).toBeVisible()
    })

    test('sem configuração: a janela explica o que falta e nada é chamado', async ({ page }) => {
      const e = await preparar(page, {
        ...DESCONECTADA,
        situacao: 'NAO_CONFIGURADA',
        faltando: ['META_APP_ID', 'META_APP_SECRET', 'INSTAGRAM_TOKEN_CHAVE'],
      })
      await page.goto('/instagram')
      await page.getByRole('button', { name: 'Conectar Instagram' }).click()
      const janela = page.getByRole('dialog', { name: 'Conectar Instagram' })
      await expect(janela.getByText('META_APP_ID')).toBeVisible()
      await expect(janela.getByText('INSTAGRAM_TOKEN_CHAVE')).toBeVisible()
      await expect(janela.getByText('docs/guia-meta.md')).toBeVisible()
      await expect(janela.getByRole('button', { name: 'Entrar com o Facebook' })).toHaveCount(0)
      expect(e.posts).toEqual([])
    })

    test('mais de uma conta: a janela abre ao voltar e a escolha conecta', async ({ page }) => {
      const e = await preparar(page, {
        ...DESCONECTADA,
        situacao: 'ESCOLHER',
        contas: [
          { id: 'ig-1', nome: '@studio.arquitetura' },
          { id: 'ig-2', nome: '@casa.de.praia' },
        ],
      })
      await page.goto('/instagram?conexao=escolher')
      const janela = page.getByRole('dialog', { name: 'Conectar Instagram' })
      await expect(janela.getByRole('button', { name: '@casa.de.praia' })).toBeVisible()
      e.conexao = CONECTADA
      await janela.getByRole('button', { name: '@studio.arquitetura' }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(page.getByText('Instagram conectado')).toBeVisible()
      expect(e.posts).toEqual([{ url: 'escolher', corpo: { id: 'ig-1' } }])
    })

    test('erro na volta do login: diz o motivo e nada muda', async ({ page }) => {
      await preparar(page, DESCONECTADA)
      await page.goto('/instagram?conexao=erro&motivo=state')
      await expect(page.getByRole('alert').filter({ hasText: 'Não foi possível conectar. Tente de novo' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Conectar Instagram' })).toBeVisible()
      expect(page.url()).not.toContain('motivo')
    })

    test('conectada: conta, hora, números da Meta e publicação da Meta sem "Apagar"', async ({ page }) => {
      await preparar(page, CONECTADA, true)
      await page.goto('/instagram')
      await expect(page.getByText('@studio.arquitetura')).toBeVisible()
      await expect(page.getByText('Atualizado em 13 jan, 14:05')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Atualizar agora' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Desconectar' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Conectar Instagram' })).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Apagar Tour pela casa' })).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Apagar Obra da semana' })).toBeVisible()
      const largura = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(largura).toBeLessThanOrEqual(0)
    })

    test('atualizar agora: sucesso, aguarde e Meta fora do ar', async ({ page }) => {
      const e = await preparar(page, CONECTADA, true)
      await page.goto('/instagram')
      await page.getByRole('button', { name: 'Atualizar agora' }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Atualizado' })).toBeVisible()
      e.respostas.atualizar = { status: 429, json: { erro: 'aguarde' } }
      await page.getByRole('button', { name: 'Atualizar agora' }).click()
      await expect(page.getByRole('alert').filter({ hasText: 'Aguarde um minuto' })).toBeVisible()
      e.respostas.atualizar = { status: 502, json: { erro: 'meta_indisponivel' } }
      e.conexao = { ...CONECTADA, ultimoErro: 'Não foi possível atualizar agora' }
      await page.getByRole('button', { name: 'Atualizar agora' }).click()
      await expect(
        page.getByText('Não foi possível atualizar agora. Última atualização boa: 13 jan, 14:05'),
      ).toBeVisible()
      // Os números guardados seguem na tela
      await expect(page.getByText('Tour pela casa')).toBeVisible()
    })

    test('vencida: pede para conectar de novo e mantém os números', async ({ page }) => {
      await preparar(page, { ...CONECTADA, situacao: 'VENCIDA' }, true)
      await page.goto('/instagram')
      await expect(page.getByText('Conexão vencida. Conecte de novo')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Conectar Instagram' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Atualizar agora' })).toHaveCount(0)
      await expect(page.getByText('Tour pela casa')).toBeVisible()
    })

    test('desconectar pede confirmação e volta ao botão de conectar', async ({ page }) => {
      const e = await preparar(page, CONECTADA, true)
      await page.goto('/instagram')
      await page.getByRole('button', { name: 'Desconectar' }).click()
      const janela = page.getByRole('dialog', { name: 'Desconectar o Instagram?' })
      await janela.getByRole('button', { name: 'Cancelar' }).click()
      expect(e.posts).toEqual([])
      await page.getByRole('button', { name: 'Desconectar' }).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Desconectar' }).click()
      await expect(page.getByRole('button', { name: 'Conectar Instagram' })).toBeVisible()
      await expect(page.getByText('Tour pela casa')).toBeVisible()
      expect(e.posts).toEqual([{ url: 'desconectar', corpo: null }])
    })

    test('a janela de semana avisa que valem os números da Meta, só com a conta conectada', async ({ page }) => {
      const e = await preparar(page, CONECTADA, true)
      await page.goto('/instagram')
      await page.getByRole('button', { name: 'Informar números da semana' }).click()
      await expect(page.getByText('Com a conta conectada, valem os números da Meta; o que você digitar só aparece onde a Meta não trouxe.')).toBeVisible()
      await page.getByRole('button', { name: 'Cancelar' }).click()
      e.conexao = DESCONECTADA
      await page.reload()
      await page.getByRole('button', { name: 'Informar números da semana' }).click()
      await expect(page.getByText('valem os números da Meta')).toHaveCount(0)
    })
  })
}
