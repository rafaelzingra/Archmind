import { expect, test, type Page } from '@playwright/test'

const TITULAR = { id: '1', nome: 'Ana', email: 'ana@studio.com', papel: 'TITULAR', escritorio: 'Studio Teste' }
const EQUIPE = { id: '2', nome: 'Bia', email: 'bia@studio.com', papel: 'EQUIPE', escritorio: 'Studio Teste' }
// Terça, 12 de janeiro de 2027: os próximos 7 dias vão até 18 de janeiro
const AGORA = new Date(2027, 0, 12, 10, 0, 0)

type C = {
  id: string
  tipo: 'PAGAR' | 'RECEBER'
  descricao: string
  contraparte: string | null
  nome: string
  valorCentavos: number
  vencimento: string
  baixada: boolean
  projeto: { id: string; nome: string; cliente: string } | null
  parcela: { numero: number; total: number } | null
}

const JATOBA = { id: 'p1', nome: 'Casa Jatobá', cliente: 'Helena e Davi Moura' }

function conta(id: string, tipo: C['tipo'], descricao: string, reais: number, vencimento: string, extra: Partial<C> = {}): C {
  return { id, tipo, descricao, contraparte: null, nome: extra.projeto?.cliente ?? descricao, valorCentavos: reais * 100, vencimento, baixada: false, projeto: null, parcela: null, ...extra }
}

// Valores do protótipo: 5.400 + 21.400 - 620 - 5.850 = 20.330
const EXEMPLO = [
  conta('r1', 'RECEBER', 'Apartamento 82', 6200, '2027-01-10', { contraparte: 'Renata Prado', nome: 'Renata Prado', parcela: { numero: 2, total: 4 } }),
  conta('r2', 'RECEBER', 'Parcela', 9800, '2027-01-15', { projeto: JATOBA, parcela: { numero: 3, total: 5 } }),
  conta('r3', 'RECEBER', 'Consultório Lume', 5400, '2027-01-20', { contraparte: 'Bianca Teles', nome: 'Bianca Teles', parcela: { numero: 1, total: 4 } }),
  conta('r4', 'RECEBER', 'Café Miúdo', 5400, '2027-01-08', { contraparte: 'Caio Lins', nome: 'Caio Lins', baixada: true, parcela: { numero: 4, total: 4 } }),
  conta('p1', 'PAGAR', 'Aluguel do estúdio', 620, '2027-01-05', { baixada: true }),
  conta('p2', 'PAGAR', 'Licença de software', 3000, '2027-01-14'),
  conta('p3', 'PAGAR', 'Plotagem', 2000, '2027-01-25'),
  conta('p4', 'PAGAR', 'Impostos', 850, '2027-01-05'),
  conta('p5', 'PAGAR', 'Seguro', 400, '2027-02-10'),
]

async function preparar(page: Page, inicial: C[], papel = TITULAR) {
  const estado = { contas: inicial.map((c) => ({ ...c })), proximo: 100, corposPost: [] as Record<string, unknown>[], chamadas: 0 }
  await page.clock.setFixedTime(AGORA)
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: papel }))
  await page.route('**/api/projetos', (route) =>
    route.fulfill({ status: 200, json: [{ id: 'p1', nome: 'Casa Jatobá', cliente: { nome: 'Helena e Davi Moura' } }] }),
  )
  await page.route('**/api/contas', async (route) => {
    const req = route.request()
    if (req.method() === 'GET') {
      estado.chamadas++
      return route.fulfill({ status: 200, json: estado.contas })
    }
    const corpo = req.postDataJSON()
    estado.corposPost.push(corpo)
    const campos: Record<string, string> = {}
    if (String(corpo.contraparte ?? '').trim().length > 120) campos.contraparte = 'Informe até 120 caracteres'
    if (!String(corpo.descricao).trim()) campos.descricao = 'Informe a descrição (até 200 caracteres)'
    if (!corpo.valorCentavos || corpo.valorCentavos < 1) campos.valorCentavos = 'Informe um valor'
    if (!corpo.vencimento) campos.vencimento = 'Informe um vencimento válido'
    if (Object.keys(campos).length) return route.fulfill({ status: 400, json: { erro: 'invalido', campos } })
    const rep = corpo.repeticao as { modo: string; quantidade: number } | undefined
    const n = rep?.quantidade ?? 1
    const [a, m, d] = String(corpo.vencimento).split('-').map(Number)
    const criadas: C[] = []
    for (let i = 0; i < n; i++) {
      const ultimoDia = new Date(a, m - 1 + i + 1, 0)
      const dia = Math.min(d, ultimoDia.getDate())
      const v = `${ultimoDia.getFullYear()}-${String(ultimoDia.getMonth() + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
      const valor = rep?.modo === 'PARCELADA' ? Math.floor(corpo.valorCentavos / n) + (i === n - 1 ? corpo.valorCentavos % n : 0) : corpo.valorCentavos
      criadas.push({
        id: `n${estado.proximo++}`,
        tipo: corpo.tipo,
        descricao: String(corpo.descricao).trim(),
        contraparte: String(corpo.contraparte ?? '').trim() || null,
        nome: String(corpo.contraparte ?? '').trim() || (corpo.projetoId ? JATOBA.cliente : String(corpo.descricao).trim()),
        valorCentavos: valor,
        vencimento: v,
        baixada: false,
        projeto: corpo.projetoId ? JATOBA : null,
        parcela: rep ? { numero: i + 1, total: n } : null,
      })
    }
    estado.contas.push(...criadas)
    return route.fulfill({ status: 201, json: criadas })
  })
  await page.route('**/api/contas/*', async (route) => {
    const req = route.request()
    const id = req.url().split('/').pop()!
    const c = estado.contas.find((x) => x.id === id)
    if (!c) return route.fulfill({ status: 404, json: { erro: 'conta_nao_encontrada' } })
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

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 800 }],
  ['celular', { width: 390, height: 800 }],
] as const) {
  test.describe(`financeiro no ${nome}`, () => {
    test.use({ viewport })

    test('totais do mês reproduzem o saldo do protótipo, sem rolagem horizontal', async ({ page }) => {
      await preparar(page, EXEMPLO)
      await page.goto('/financeiro')
      await expect(page.getByRole('heading', { name: 'Janeiro de 2027' })).toBeVisible()
      const totais = page.locator('dl.totais')
      await expect(totais.locator('div').nth(0)).toHaveText('RecebidoR$ 5.400')
      await expect(totais.locator('div').nth(1)).toHaveText('A receberR$ 21.400')
      await expect(totais.locator('div').nth(2)).toHaveText('PagoR$ 620')
      await expect(totais.locator('div').nth(3)).toHaveText('A pagarR$ 5.850')
      await expect(totais.locator('div').nth(4)).toHaveText('Saldo previstoR$ 20.330')
      const largura = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
      expect(largura[0]).toBeLessThanOrEqual(largura[1])
    })

    test('não há resumo de vencidas nem de próximos vencimentos', async ({ page }) => {
      await preparar(page, EXEMPLO)
      for (const mes of ['', '?mes=2027-02']) {
        await page.goto('/financeiro' + mes)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await expect(page.getByRole('region', { name: 'Vencidas e próximos vencimentos' })).toHaveCount(0)
        await expect(page.getByText(/vencidas?:|próximos 7 dias/)).toHaveCount(0)
      }
    })

    test('título do mês com setas discretas, Hoje só fora do mês atual e ordem do protótipo', async ({ page }) => {
      await preparar(page, EXEMPLO)
      await page.goto('/financeiro')
      await expect(page.getByRole('button', { name: 'Hoje' })).toHaveCount(0)
      const titulo = await page.getByRole('heading', { name: 'Janeiro de 2027' }).boundingBox()
      const totais = await page.locator('dl.totais').boundingBox()
      const seletor = await page.getByRole('group', { name: 'Tipo de conta' }).boundingBox()
      const primeira = await page.getByRole('listitem').first().boundingBox()
      expect(titulo!.y).toBeLessThan(totais!.y)
      expect(totais!.y).toBeLessThan(seletor!.y)
      expect(seletor!.y).toBeLessThan(primeira!.y)
      await page.getByRole('button', { name: 'Próximo mês' }).click()
      await expect(page.getByRole('button', { name: 'Hoje' })).toBeVisible()
    })

    test('o nome vem da contraparte, do cliente do projeto ou da descrição', async ({ page }) => {
      await preparar(page, EXEMPLO)
      await page.goto('/financeiro')
      await expect(linha(page, 'Renata Prado')).toContainText('Apartamento 82, parcela 2 de 4')
      await expect(linha(page, 'Helena e Davi Moura')).toContainText('Casa Jatobá, parcela 3 de 5')
      await page.getByRole('button', { name: 'A pagar', exact: true }).click()
      await expect(linha(page, 'Plotagem')).toContainText('Vence 25 jan')
    })

    test('abas, atraso e navegação de meses', async ({ page }) => {
      await preparar(page, EXEMPLO)
      await page.goto('/financeiro')
      await expect(linha(page, 'Renata Prado')).toContainText('Em atraso')
      await expect(linha(page, 'Renata Prado')).toContainText('Vence 10 jan')
      await expect(linha(page, 'Renata Prado')).toContainText('Apartamento 82, parcela 2 de 4')
      await expect(linha(page, 'Helena e Davi Moura')).toContainText('Casa Jatobá')
      await expect(linha(page, 'Helena e Davi Moura')).toContainText('Em aberto')
      await expect(linha(page, 'Caio Lins')).toContainText('Recebida')
      await expect(page.getByText('Aluguel do estúdio')).toHaveCount(0)
      await page.getByRole('button', { name: 'A pagar', exact: true }).click()
      await expect(page).toHaveURL(/aba=pagar/)
      await expect(linha(page, 'Aluguel do estúdio')).toContainText('Paga')
      await expect(linha(page, 'Impostos')).toContainText('Em atraso')
      await page.getByRole('button', { name: 'Próximo mês' }).click()
      await expect(page.getByRole('heading', { name: 'Fevereiro de 2027' })).toBeVisible()
      await expect(page).toHaveURL(/mes=2027-02/)
      await expect(linha(page, 'Seguro')).toBeVisible()
      await page.getByRole('button', { name: 'Próximo mês' }).click()
      await expect(page.getByText('Nenhuma conta neste mês')).toBeVisible()
      await page.getByRole('button', { name: 'Hoje' }).click()
      await expect(page.getByRole('heading', { name: 'Janeiro de 2027' })).toBeVisible()
      await page.getByRole('button', { name: 'Mês anterior' }).click()
      await expect(page.getByRole('heading', { name: 'Dezembro de 2026' })).toBeVisible()
    })

    test('a ação da linha fica visível e clicável, e Excluir é só texto discreto', async ({ page }) => {
      await preparar(page, EXEMPLO)
      await page.goto('/financeiro')
      const acao = linha(page, 'Renata Prado').getByRole('button', { name: 'Registrar recebimento' })
      await expect(acao).toBeVisible()
      await acao.click({ trial: true })
      const caixa = await acao.boundingBox()
      expect(caixa!.x + caixa!.width).toBeLessThanOrEqual(page.viewportSize()!.width)
      await expect(linha(page, 'Renata Prado').getByRole('button', { name: /Excluir/ })).toHaveClass(/botao-discreto/)
      const largura = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
      expect(largura[0]).toBeLessThanOrEqual(largura[1])
    })

    test('no celular totais e linha ficam em coluna única; no computador, totais lado a lado', async ({ page }) => {
      await preparar(page, EXEMPLO)
      await page.goto('/financeiro')
      await expect(page.getByRole('heading', { name: 'Janeiro de 2027' })).toBeVisible()
      const totais = page.locator('dl.totais > div')
      const xs = await totais.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().x)))
      if (nome === 'celular') {
        expect(new Set(xs).size).toBe(1)
        const texto = await linha(page, 'Renata Prado').locator('.conta-texto').boundingBox()
        const acoes = await linha(page, 'Renata Prado').locator('.conta-acoes').boundingBox()
        expect(acoes!.y).toBeGreaterThan(texto!.y + texto!.height - 1)
      } else {
        expect(new Set(xs).size).toBe(5)
      }
    })

    test('baixa e desfaz atualizando os totais', async ({ page }) => {
      await preparar(page, EXEMPLO)
      await page.goto('/financeiro')
      await linha(page, 'Bianca Teles').getByRole('button', { name: 'Registrar recebimento' }).click()
      await expect(linha(page, 'Bianca Teles')).toContainText('Recebida')
      await expect(page.locator('.recado')).toHaveText('Recebimento registrado')
      await expect(page.locator('dl.totais div').nth(0)).toHaveText('RecebidoR$ 10.800')
      await expect(page.locator('dl.totais div').nth(1)).toHaveText('A receberR$ 16.000')
      await linha(page, 'Bianca Teles').getByRole('button', { name: 'Desfazer a baixa de Bianca Teles' }).click()
      await expect(linha(page, 'Bianca Teles')).toContainText('Em aberto')
      await expect(page.locator('dl.totais div').nth(4)).toHaveText('Saldo previstoR$ 20.330')
      await page.getByRole('button', { name: 'A pagar', exact: true }).click()
      await linha(page, 'Plotagem').getByRole('button', { name: 'Marcar como paga' }).click()
      await expect(linha(page, 'Plotagem')).toContainText('Paga')
    })

    test('exclui só a conta escolhida e 404 recarrega com aviso', async ({ page }) => {
      const estado = await preparar(page, EXEMPLO)
      page.on('dialog', (d) => d.accept())
      await page.goto('/financeiro')
      await linha(page, 'Caio Lins').getByRole('button', { name: /Excluir/ }).click()
      await expect(page.getByText('Caio Lins')).toHaveCount(0)
      await expect(linha(page, 'Renata Prado')).toBeVisible()
      await expect(page.locator('dl.totais div').nth(0)).toHaveText('RecebidoR$ 0')
      estado.contas = estado.contas.filter((c) => c.id !== 'r3')
      await linha(page, 'Bianca Teles').getByRole('button', { name: 'Registrar recebimento' }).click()
      await expect(page.getByRole('alert')).toHaveText('Conta não encontrada')
      await expect(page.getByText('Bianca Teles')).toHaveCount(0)
    })

    test('vazio mostra a mensagem', async ({ page }) => {
      await preparar(page, [])
      await page.goto('/financeiro')
      await expect(page.getByText('Nenhuma conta neste mês')).toBeVisible()
      await expect(page.locator('dl.totais div').nth(4)).toHaveText('Saldo previstoR$ 0')
    })
  })
}

test.describe('financeiro: acesso', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('equipe não vê o menu nem a tela e a API não é chamada', async ({ page }) => {
    const estado = await preparar(page, EXEMPLO, EQUIPE)
    await page.goto('/financeiro')
    await expect(page.getByText('Você não tem acesso a esta área')).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Financeiro' })).toHaveCount(0)
    expect(estado.chamadas).toBe(0)
  })

  test('falha do servidor mostra a mensagem geral', async ({ page }) => {
    await preparar(page, [])
    await page.route('**/api/contas', (route) => route.fulfill({ status: 500, json: { erro: 'x' } }))
    await page.goto('/financeiro')
    await expect(page.getByText('Algo deu errado. Tente de novo')).toBeVisible()
  })
})

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 800 }],
  ['celular', { width: 390, height: 800 }],
] as const) {
  test.describe(`formulário Novo no ${nome}`, () => {
    test.use({ viewport })

    test('cria conta única com projeto e converte "1.234,56" em centavos', async ({ page }) => {
      const estado = await preparar(page, [])
      await page.goto('/financeiro')
      await page.getByRole('button', { name: 'Novo', exact: true }).click()
      const janela = page.getByRole('dialog', { name: 'Novo' })
      await janela.getByLabel('Tipo', { exact: true }).selectOption('RECEBER')
      await janela.getByLabel('De quem').fill('  Entrada da obra ')
      await janela.getByLabel('Do que se trata').fill('Entrada')
      await janela.getByLabel('Valor em reais').fill('R$ 1.234,56')
      await janela.getByLabel('Vence em').fill('2027-01-20')
      await janela.getByLabel('Projeto').selectOption('p1')
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(linha(page, 'Entrada da obra')).toContainText('R$ 1.234,56')
      expect(estado.corposPost[0]).toMatchObject({
        tipo: 'RECEBER',
        contraparte: 'Entrada da obra',
        descricao: 'Entrada',
        valorCentavos: 123456,
        vencimento: '2027-01-20',
        projetoId: 'p1',
      })
      expect(estado.corposPost[0]).not.toHaveProperty('repeticao')
    })

    test('parcelado cria N contas e vai para o mês do primeiro vencimento', async ({ page }) => {
      const estado = await preparar(page, [])
      await page.goto('/financeiro')
      await page.getByRole('button', { name: 'Novo', exact: true }).click()
      const janela = page.getByRole('dialog', { name: 'Novo' })
      await janela.getByLabel('Tipo', { exact: true }).selectOption('PAGAR')
      await janela.getByLabel('Repetição').selectOption('PARCELADA')
      await janela.getByLabel('Para quem').fill('Marcenaria')
      await janela.getByLabel('Do que se trata').fill('Móveis')
      await janela.getByLabel('Valor em reais').fill('10,00')
      await janela.getByLabel('Vence em').fill('2027-01-31')
      await janela.getByLabel('Quantidade de parcelas').fill('3')
      await janela.getByRole('button', { name: 'Salvar' }).click()
      expect(estado.corposPost[0]).toMatchObject({ valorCentavos: 1000, repeticao: { modo: 'PARCELADA', quantidade: 3 } })
      await expect(page).toHaveURL(/aba=pagar/)
      await expect(linha(page, 'Marcenaria')).toContainText('parcela 1 de 3')
      await expect(linha(page, 'Marcenaria')).toContainText('R$ 3,33')
      await page.getByRole('button', { name: 'Próximo mês' }).click()
      await expect(linha(page, 'Marcenaria')).toContainText('Vence 28 fev')
      await page.getByRole('button', { name: 'Próximo mês' }).click()
      await expect(linha(page, 'Marcenaria')).toContainText('Vence 31 mar')
      await expect(linha(page, 'Marcenaria')).toContainText('R$ 3,34')
    })

    test('todo mês cria contas com o mesmo valor', async ({ page }) => {
      const estado = await preparar(page, [])
      await page.goto('/financeiro')
      await page.getByRole('button', { name: 'Novo', exact: true }).click()
      const janela = page.getByRole('dialog', { name: 'Novo' })
      await janela.getByLabel('Repetição').selectOption('MENSAL')
      await janela.getByLabel('Para quem').fill('Aluguel')
      await janela.getByLabel('Do que se trata').fill('Estúdio')
      await janela.getByLabel('Valor em reais').fill('500')
      await janela.getByLabel('Vence em').fill('2027-02-10')
      await janela.getByLabel('Quantidade de meses').fill('4')
      await janela.getByRole('button', { name: 'Salvar' }).click()
      expect(estado.contas).toHaveLength(4)
      expect(estado.corposPost[0]).toMatchObject({ valorCentavos: 50000, repeticao: { modo: 'MENSAL', quantidade: 4 } })
      await expect(page.getByRole('heading', { name: 'Fevereiro de 2027' })).toBeVisible()
      await expect(linha(page, 'Aluguel')).toContainText('parcela 1 de 4')
    })

    test('erros de campo aparecem ao lado do campo e nada é enviado', async ({ page }) => {
      const estado = await preparar(page, [])
      await page.goto('/financeiro')
      await page.getByRole('button', { name: 'Novo', exact: true }).click()
      const janela = page.getByRole('dialog', { name: 'Novo' })
      await janela.getByLabel('Vence em').fill('')
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(janela.getByText('Informe para quem')).toBeVisible()
      await expect(janela.getByText('Informe um valor entre')).toBeVisible()
      await expect(janela.getByText('Informe um vencimento válido')).toBeVisible()
      for (const ruim of ['0', '0,00', '-5', '1,234', '1.2345', '12.34.56', '1,2,3', 'abc', '1e3', '10000000']) {
        await janela.getByLabel('Valor em reais').fill(ruim)
        await janela.getByRole('button', { name: 'Salvar' }).click()
        await expect(janela.getByText('Informe um valor entre')).toBeVisible()
      }
      await janela.getByLabel('Repetição').selectOption('PARCELADA')
      await janela.getByLabel('Valor em reais').fill('0,05')
      await janela.getByLabel('Quantidade de parcelas').fill('6')
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(janela.getByText('ao menos 1 centavo por parcela')).toBeVisible()
      await janela.getByLabel('Quantidade de parcelas').fill('61')
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(janela.getByText('Informe de 2 a 60 meses')).toBeVisible()
      expect(estado.corposPost).toHaveLength(0)
    })

    test('erro do servidor em campo e cancelar', async ({ page }) => {
      await preparar(page, [])
      await page.route('**/api/contas', (route) =>
        route.request().method() === 'POST'
          ? route.fulfill({ status: 400, json: { erro: 'invalido', campos: { contraparte: 'Informe até 120 caracteres' } } })
          : route.fulfill({ status: 200, json: [] }),
      )
      await page.goto('/financeiro')
      await page.getByRole('button', { name: 'Novo', exact: true }).click()
      const janela = page.getByRole('dialog', { name: 'Novo' })
      await janela.getByLabel('Para quem').fill('x')
      await janela.getByLabel('Do que se trata').fill('y')
      await janela.getByLabel('Valor em reais').fill('10')
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(janela.getByText('Informe até 120 caracteres')).toBeVisible()
      await janela.getByRole('button', { name: 'Cancelar' }).click()
      await expect(janela).toHaveCount(0)
    })
  })
}
