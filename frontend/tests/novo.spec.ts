import { expect, test, type Page } from '@playwright/test'

const TITULAR = { id: '1', nome: 'Ana', email: 'ana@studio.com', papel: 'TITULAR', escritorio: 'Studio Teste' }
const EQUIPE = { ...TITULAR, id: '2', nome: 'Bia', papel: 'EQUIPE' }
const PROJETO = {
  id: 'p1',
  nome: 'Casa Jatobá',
  prazo: '2027-03-10',
  areaM2: 100,
  etapa: 'OBRA',
  cliente: { id: 'c1', nome: 'Maria', email: null, telefone: null },
}
// Quarta-feira, 13 de janeiro de 2027
const AGORA = new Date(2027, 0, 13, 10, 0, 0)

type Tarefa = { id: string; titulo: string; dia: string | null; concluida: boolean; projeto: null }
const tarefa = (id: string, titulo: string, dia: string | null): Tarefa => ({ id, titulo, dia, concluida: false, projeto: null })

function cot(id: string, nome: string, situacao: string) {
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
    criadoEm: AGORA.toISOString(),
    enviadoEm: null,
    aceitoEm: null,
    projetoId: null,
  }
}

type Estado = {
  tarefas: Tarefa[]
  cotacoes: ReturnType<typeof cot>[]
  avisos: unknown[]
  contas: unknown[]
  chamadas: string[]
  posts: Record<string, unknown[]>
  projetos: 'ok' | 'erro'
  pendencias: 'ok' | 'erro'
  postStatus: number | null
}

async function servidor(page: Page, usuario = TITULAR): Promise<Estado> {
  const e: Estado = {
    tarefas: [],
    cotacoes: [],
    avisos: [],
    contas: [],
    chamadas: [],
    posts: {},
    projetos: 'ok',
    pendencias: 'ok',
    postStatus: null,
  }
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: usuario }))
  await page.route('**/api/projetos', (route) =>
    e.projetos === 'erro' ? route.fulfill({ status: 500, json: {} }) : route.fulfill({ status: 200, json: [PROJETO] }),
  )
  await page.route('**/api/clientes', (route) => route.fulfill({ status: 200, json: [] }))
  await page.route('**/api/agenda?*', (route) => route.fulfill({ status: 200, json: { compromissos: [], prazos: [], orcamentos: [] } }))
  const lista = (nome: 'avisos' | 'cotacoes' | 'contas' | 'tarefas') =>
    page.route(`**/api/${nome}`, (route) => {
      const req = route.request()
      e.chamadas.push(`${req.method()} ${nome}`)
      if (req.method() === 'GET') {
        if (e.pendencias === 'erro') return route.fulfill({ status: 500, json: {} })
        return route.fulfill({ status: 200, json: e[nome] })
      }
      const corpo = req.postDataJSON()
      ;(e.posts[nome] ??= []).push(corpo)
      if (e.postStatus) return route.fulfill({ status: e.postStatus, json: { erro: 'x' } })
      if (nome === 'tarefas') {
        const nova = tarefa(`n${e.tarefas.length + 1}`, corpo.titulo, corpo.dia)
        e.tarefas.push(nova)
        return route.fulfill({ status: 201, json: nova })
      }
      if (nome === 'cotacoes') {
        const nova = cot('novo1', corpo.solicitante.nome, 'NOVO')
        e.cotacoes.push(nova)
        return route.fulfill({ status: 201, json: nova })
      }
      if (nome === 'contas') {
        const nova = {
          id: 'k1',
          tipo: corpo.tipo,
          descricao: corpo.descricao,
          contraparte: corpo.contraparte || null,
          nome: corpo.contraparte || corpo.descricao,
          valorCentavos: corpo.valorCentavos,
          vencimento: corpo.vencimento,
          baixada: false,
          projeto: null,
          parcela: null,
        }
        e.contas.push(nova)
        return route.fulfill({ status: 201, json: [nova] })
      }
      return route.fulfill({ status: 404, json: {} })
    })
  if (usuario.papel === 'TITULAR') for (const n of ['avisos', 'cotacoes', 'contas'] as const) await lista(n)
  else {
    for (const n of ['avisos', 'cotacoes', 'contas'] as const) {
      await page.route(`**/api/${n}`, (route) => {
        e.chamadas.push(`${route.request().method()} ${n}`)
        return route.fulfill({ status: 403, json: { erro: 'sem_permissao' } })
      })
    }
  }
  await lista('tarefas')
  await page.route('**/api/compromissos/*', (route) => route.fulfill({ status: 404, json: { erro: 'compromisso_nao_encontrado' } }))
  await page.route('**/api/compromissos', (route) => {
    const corpo = route.request().postDataJSON()
    ;(e.posts.compromissos ??= []).push(corpo)
    return route.fulfill({
      status: 201,
      json: { id: 'm1', titulo: corpo.titulo, tipo: corpo.tipo, dia: corpo.dia, inicio: corpo.inicio, fim: corpo.fim, local: corpo.local ?? null, projeto: null },
    })
  })
  return e
}

const novo = (page: Page) => page.getByRole('button', { name: 'Novo', exact: true })
const janela = (page: Page) => page.getByRole('dialog', { name: 'Novo' })

test.describe('Novo e avisos no computador', () => {
  test.use({ viewport: { width: 1280, height: 800 } })
  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: AGORA })
  })

  test('C2: contador de Cotações soma NOVO e A_ENVIAR e some em zero', async ({ page }) => {
    const e = await servidor(page)
    e.cotacoes = [cot('a', 'A', 'NOVO'), cot('b', 'B', 'NOVO'), cot('c', 'C', 'A_ENVIAR'), cot('d', 'D', 'AGUARDANDO'), cot('e', 'E', 'ACEITO')]
    await page.goto('/tarefas')
    const link = page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: /Cotações/ })
    await expect(link.locator('.item-contador')).toHaveText('3')
    e.cotacoes = [cot('d', 'D', 'AGUARDANDO')]
    await page.clock.fastForward(16000)
    await expect(link.locator('.item-contador')).toHaveCount(0)
  })

  for (const [caminho, opcao] of [
    ['/painel', 'TAREFA'],
    ['/tarefas', 'TAREFA'],
    ['/agenda', 'COMPROMISSO'],
    ['/cotacoes', 'PEDIDO'],
    ['/financeiro', 'CONTA'],
    ['/projetos', 'TAREFA'],
  ] as const) {
    test(`C3: em ${caminho} o Novo abre em ${opcao}`, async ({ page }) => {
      await servidor(page)
      await page.goto(caminho)
      await novo(page).click()
      await expect(janela(page).getByLabel('O que é')).toHaveValue(opcao)
    })
  }

  test('C3: em /projetos/:id o projeto vem escolhido', async ({ page }) => {
    await servidor(page)
    await page.route('**/api/projetos/p1', (route) => route.fulfill({ status: 200, json: PROJETO }))
    await page.route('**/api/projetos/p1/**', (route) => route.fulfill({ status: 200, json: [] }))
    await page.goto('/projetos/p1')
    await novo(page).click()
    await expect(janela(page).getByLabel('Projeto')).toHaveValue('p1')
    await janela(page).getByLabel('O que é').selectOption('COMPROMISSO')
    await expect(janela(page).getByLabel('Projeto')).toHaveValue('p1')
  })

  test('C4: tarefa salva, vai para Tarefas e mostra Salvo, que some sozinho', async ({ page }) => {
    const e = await servidor(page)
    await page.goto('/painel')
    await novo(page).click()
    await janela(page).getByLabel('O que precisa ser feito').fill('Ligar para o marceneiro')
    await janela(page).getByRole('button', { name: 'Salvar' }).click()
    await expect(page).toHaveURL(/\/tarefas$/)
    await expect(janela(page)).toHaveCount(0)
    await expect(page.getByRole('status').filter({ hasText: 'Salvo' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('Ligar para o marceneiro')
    expect(e.posts.tarefas[0]).toEqual({ titulo: 'Ligar para o marceneiro', projetoId: null, dia: '2027-01-13' })
    await page.clock.fastForward(3500)
    await expect(page.getByRole('status').filter({ hasText: 'Salvo' })).toHaveCount(0)
  })

  test('C4: compromisso à noite termina às 23:59 e conta vai para o mês e a aba dela', async ({ page }) => {
    const e = await servidor(page)
    await page.goto('/painel')
    await novo(page).click()
    await janela(page).getByLabel('O que é').selectOption('COMPROMISSO')
    await janela(page).getByLabel('Com quem ou sobre o quê').fill('Jantar com cliente')
    await janela(page).getByLabel('Hora').fill('23:30')
    await janela(page).getByRole('button', { name: 'Salvar' }).click()
    await expect(page).toHaveURL(/\/agenda\?semana=2027-01-11$/)
    expect(e.posts.compromissos[0]).toMatchObject({ inicio: '23:30', fim: '23:59', tipo: 'REUNIAO', dia: '2027-01-13' })

    await novo(page).click()
    await janela(page).getByLabel('O que é').selectOption('CONTA')
    await janela(page).getByLabel('Para quem').fill('Marcenaria')
    await janela(page).getByLabel('Do que se trata').fill('Armários da cozinha')
    await janela(page).getByLabel('Tipo', { exact: true }).selectOption('PAGAR')
    await janela(page).getByLabel('Valor em reais').fill('1.234,56')
    await janela(page).getByLabel('Vence em').fill('2027-02-10')
    await janela(page).getByRole('button', { name: 'Salvar' }).click()
    await expect(page).toHaveURL(/\/financeiro\?mes=2027-02&aba=pagar$/)
    expect(e.posts.contas[0]).toMatchObject({ tipo: 'PAGAR', contraparte: 'Marcenaria', descricao: 'Armários da cozinha', valorCentavos: 123456, vencimento: '2027-02-10' })
  })

  test('C5: conta pede De quem ou Para quem, bloqueia vazio e acima de 120 e envia contraparte', async ({ page }) => {
    const e = await servidor(page)
    await page.goto('/financeiro')
    await novo(page).click()
    await janela(page).getByLabel('O que é').selectOption('CONTA')
    await janela(page).getByLabel('Tipo', { exact: true }).selectOption('RECEBER')
    await expect(janela(page).getByLabel('De quem')).toBeVisible()
    await janela(page).getByLabel('Do que se trata').fill('Entrada')
    await janela(page).getByLabel('Valor em reais').fill('100')
    await janela(page).getByRole('button', { name: 'Salvar' }).click()
    await expect(janela(page).getByText('Informe de quem (até 120 caracteres)')).toBeVisible()
    await janela(page).getByLabel('De quem').fill('a'.repeat(121))
    await janela(page).getByRole('button', { name: 'Salvar' }).click()
    await expect(janela(page).getByText('Informe até 120 caracteres')).toBeVisible()
    expect(e.posts.contas ?? []).toHaveLength(0)
    await janela(page).getByLabel('De quem').fill('  Renata Prado ')
    await janela(page).getByRole('button', { name: 'Salvar' }).click()
    await expect(page).toHaveURL(/\/financeiro/)
    expect(e.posts.contas[0]).toMatchObject({ tipo: 'RECEBER', contraparte: 'Renata Prado', descricao: 'Entrada' })
  })

  test('C5: Esc, clique fora e Fechar fecham o Novo e devolvem o foco ao botão', async ({ page }) => {
    await servidor(page)
    await page.goto('/painel')
    for (const fechar of [
      () => page.keyboard.press('Escape'),
      () => page.mouse.click(5, 5),
      () => janela(page).getByRole('button', { name: 'Fechar' }).click(),
    ]) {
      await novo(page).click()
      await expect(janela(page)).toBeVisible()
      await fechar()
      await expect(janela(page)).toHaveCount(0)
      await expect(novo(page)).toBeFocused()
    }
  })

  test('C5: Esc, clique fora e Fechar fecham os avisos e devolvem o foco ao sino', async ({ page }) => {
    await servidor(page)
    await page.goto('/painel')
    const sino = page.getByRole('button', { name: /^Avisos/ })
    const lateral = page.getByRole('dialog', { name: 'Avisos' })
    for (const fechar of [
      () => page.keyboard.press('Escape'),
      () => page.mouse.click(5, 5),
      () => lateral.getByRole('button', { name: 'Fechar' }).click(),
    ]) {
      await sino.click()
      await expect(lateral).toBeVisible()
      await fechar()
      await expect(lateral).toHaveCount(0)
      await expect(sino).toBeFocused()
    }
  })

  test('C10: o foco entra na janela e Tab e Shift+Tab ficam dentro dela', async ({ page }) => {
    await servidor(page)
    await page.goto('/painel')
    await novo(page).click()
    const dentro = () => page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))
    expect(await dentro()).toBe(true)
    await expect(janela(page).getByLabel('O que é')).toBeFocused()
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab')
      expect(await dentro()).toBe(true)
    }
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Shift+Tab')
      expect(await dentro()).toBe(true)
    }
  })

  test('C11: sem pendências a lateral diz Nada pede decisão agora e o sino fica sem contagem', async ({ page }) => {
    await servidor(page)
    await page.goto('/painel')
    await expect(page.getByRole('button', { name: 'Avisos', exact: true })).toBeVisible()
    await expect(page.locator('.sino-contagem')).toHaveCount(0)
    await page.getByRole('button', { name: 'Avisos' }).click()
    await expect(page.getByRole('dialog', { name: 'Avisos' })).toContainText('Nada pede decisão agora')
  })

  test('C6: a lateral lista as mesmas pendências do painel, na mesma ordem', async ({ page }) => {
    const e = await servidor(page)
    e.tarefas = [tarefa('t1', 'Mandar fotos', '2027-01-08')]
    e.cotacoes = [cot('a', 'Lia', 'A_ENVIAR'), cot('b', 'Ze', 'NOVO')]
    e.avisos = [
      { tipo: 'ORCAMENTO_ATRASADO', cotacaoId: 'a', solicitante: 'Lia', dia: '2027-01-05', quando: '2027-01-05' },
      { tipo: 'NOVA_SOLICITACAO', cotacaoId: 'b', solicitante: 'Ze', dia: null, quando: AGORA.toISOString() },
    ]
    e.contas = [
      {
        id: 'k1',
        tipo: 'RECEBER',
        descricao: 'Entrada',
        nome: 'Parcela de Renata',
        valorCentavos: 620000,
        vencimento: '2027-01-03',
        baixada: false,
        projeto: null,
        parcela: null,
      },
    ]
    await page.route('**/api/estudio', (route) =>
      route.fulfill({
        status: 200,
        json: {
          ligado: true,
          sugestoes: {},
          trabalhos: [
            { id: 'w1', agente: 'revisao-de-executivos', titulo: 'Revisar pranchas', estado: 'PRONTO', passo: null, erro: null, temResultado: true, projeto: { id: 'p1', nome: 'Casa Jatobá' } },
          ],
        },
      }),
    )
    await page.goto('/painel')
    const doPainel = page.locator('section[aria-labelledby="t-precisa"] li')
    await expect(doPainel).toHaveCount(5)
    await expect(doPainel.nth(1)).toContainText('Parcela de Renata em atraso')
    await expect(doPainel.nth(4)).toContainText('Agente terminou')
    const textosPainel = await doPainel.allInnerTexts()
    await expect(page.getByRole('button', { name: 'Avisos, 5 novos' })).toBeVisible()
    await page.getByRole('button', { name: /^Avisos/ }).click()
    const lateral = page.getByRole('dialog', { name: 'Avisos' }).locator('li')
    await expect(lateral).toHaveCount(5)
    expect(await lateral.allInnerTexts()).toEqual(textosPainel)
    await lateral.nth(1).getByRole('link').click()
    await expect(page).toHaveURL(/\/financeiro\?mes=2027-01&aba=receber$/)
    await expect(page.getByRole('dialog', { name: 'Avisos' })).toHaveCount(0)
  })

  test('C12: sino atualiza em 15 s com a aba visível, não com ela oculta, ao voltar e depois de salvar pelo Novo', async ({ page }) => {
    const e = await servidor(page)
    await page.addInitScript(() => {
      Object.defineProperty(document, 'hidden', { get: () => (window as unknown as { __oculta?: boolean }).__oculta === true })
    })
    e.tarefas = [tarefa('t1', 'Mandar fotos', '2027-01-08')]
    await page.goto('/painel')
    const sino = (n: number) => page.getByRole('button', { name: n ? `Avisos, ${n} novos` : 'Avisos', exact: true })
    await expect(sino(1)).toBeVisible()

    e.tarefas.push(tarefa('t2', 'Enviar ata', '2027-01-07'))
    await page.clock.fastForward(16000)
    await expect(sino(2)).toBeVisible()

    await page.evaluate(() => ((window as unknown as { __oculta: boolean }).__oculta = true))
    e.tarefas.push(tarefa('t3', 'Visitar obra', '2027-01-06'))
    await page.clock.fastForward(16000)
    await expect(sino(2)).toBeVisible()
    await page.evaluate(() => {
      ;(window as unknown as { __oculta: boolean }).__oculta = false
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await expect(sino(3)).toBeVisible()

    // salvar pelo Novo atualiza na hora, sem esperar os 15 s
    await novo(page).click()
    await janela(page).getByLabel('O que precisa ser feito').fill('Devolver chaves')
    await janela(page).getByLabel('Dia').fill('2027-01-04')
    await janela(page).getByRole('button', { name: 'Salvar' }).click()
    await expect(sino(4)).toBeVisible()
  })

  test('C13: campo vazio não chama a API; falha 500 mantém dados e janela', async ({ page }) => {
    const e = await servidor(page)
    await page.goto('/painel')
    await novo(page).click()
    await janela(page).getByRole('button', { name: 'Salvar' }).click()
    await expect(janela(page).getByText('Informe o título da tarefa')).toBeVisible()
    expect(e.posts.tarefas ?? []).toHaveLength(0)
    e.postStatus = 500
    await janela(page).getByLabel('O que precisa ser feito').fill('Falha')
    await janela(page).getByRole('button', { name: 'Salvar' }).click()
    await expect(janela(page).getByRole('alert')).toHaveText('Algo deu errado. Tente de novo')
    await expect(janela(page).getByLabel('O que precisa ser feito')).toHaveValue('Falha')
    await expect(page).toHaveURL(/\/painel$/)
  })

  test('C14: projetos que não carregam avisam e deixam salvar sem projeto', async ({ page }) => {
    const e = await servidor(page)
    e.projetos = 'erro'
    await page.goto('/painel')
    await novo(page).click()
    await expect(janela(page).getByText('Não foi possível carregar os projetos')).toBeVisible()
    await janela(page).getByLabel('O que precisa ser feito').fill('Sem projeto')
    await janela(page).getByRole('button', { name: 'Salvar' }).click()
    await expect(page).toHaveURL(/\/tarefas$/)
    expect(e.posts.tarefas[0]).toMatchObject({ projetoId: null })
  })

  test('C14: pendências que falham mostram o erro e Tentar de novo recarrega', async ({ page }) => {
    const e = await servidor(page)
    e.pendencias = 'erro'
    await page.goto('/painel')
    await page.getByRole('button', { name: /^Avisos/ }).click()
    const lateral = page.getByRole('dialog', { name: 'Avisos' })
    await expect(lateral).toContainText('Não foi possível carregar')
    e.pendencias = 'ok'
    e.tarefas = [tarefa('t1', 'Mandar fotos', '2027-01-08')]
    await lateral.getByRole('button', { name: 'Tentar de novo' }).click()
    await expect(lateral).toContainText('Mandar fotos')
    await expect(lateral).not.toContainText('Não foi possível carregar')
  })

  test('C9: nenhuma tela tem botão ou formulário próprio de criação', async ({ page }) => {
    await servidor(page)
    for (const caminho of ['/tarefas', '/cotacoes', '/financeiro', '/agenda']) {
      await page.goto(caminho)
      await expect(page.getByRole('button', { name: 'Novo', exact: true })).toHaveCount(1)
      // a Agenda tem o atalho "Novo compromisso", como no protótipo; ele abre a mesma janela
      await expect(page.getByRole('button', { name: 'Novo compromisso' })).toHaveCount(caminho === '/agenda' ? 1 : 0)
      for (const nome of ['Nova conta', 'Novo pedido', 'Nova tarefa', 'Criar tarefa', 'Criar conta', 'Registrar pedido']) {
        await expect(page.getByRole('button', { name: nome })).toHaveCount(0)
      }
    }
    await page.goto('/agenda/compromissos/novo?dia=2027-01-13')
    await expect(page.getByRole('heading', { name: 'Compromisso não encontrado' })).toBeVisible()
  })
})

test.describe('equipe', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('C8: Novo só tem tarefa e compromisso e nada chama cotações, contas nem avisos', async ({ page }) => {
    const e = await servidor(page, EQUIPE)
    await page.goto('/cotacoes')
    await expect(page.getByText('Você não tem acesso a esta área')).toBeVisible()
    await novo(page).click()
    await expect(janela(page).getByLabel('O que é')).toHaveValue('TAREFA')
    await expect(janela(page).getByLabel('O que é').locator('option')).toHaveText(['Tarefa', 'Compromisso'])
    await janela(page).getByLabel('O que precisa ser feito').fill('Da equipe')
    await janela(page).getByRole('button', { name: 'Salvar' }).click()
    await expect(page).toHaveURL(/\/tarefas$/)
    await page.goto('/financeiro')
    await page.goto('/agenda')
    await novo(page).click()
    await expect(janela(page).getByLabel('O que é')).toHaveValue('COMPROMISSO')
    expect(e.chamadas.filter((c) => /avisos|cotacoes|contas/.test(c))).toEqual([])
  })
})

test.describe('Novo no celular', () => {
  test.use({ viewport: { width: 390, height: 780 } })

  test('a janela cabe com margem de 16 px e a lateral abre em tela cheia', async ({ page }) => {
    await servidor(page)
    await page.goto('/painel')
    await novo(page).click()
    const caixa = await janela(page).boundingBox()
    expect(caixa!.x).toBe(16)
    expect(caixa!.width).toBe(358)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: /^Avisos/ }).click()
    const lateral = await page.getByRole('dialog', { name: 'Avisos' }).boundingBox()
    expect(lateral!.width).toBeGreaterThanOrEqual(388)
    expect(lateral!.height).toBeGreaterThanOrEqual(770)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
})
