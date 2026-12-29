import { expect, test, type Page } from '@playwright/test'

const TITULAR = { id: '1', nome: 'Ana', email: 'ana@studio.com', papel: 'TITULAR', escritorio: 'Studio Teste' }
const EQUIPE = { id: '2', nome: 'Bia', email: 'bia@studio.com', papel: 'EQUIPE', escritorio: 'Studio Teste' }
// Quarta, 13 de janeiro de 2027
const AGORA = new Date(2027, 0, 13, 10, 0, 0)

function conta(id: string, tipo: 'PAGAR' | 'RECEBER', nome: string, reais: number, vencimento: string, baixada = false) {
  return { id, tipo, descricao: `Descrição de ${nome}`, nome, valorCentavos: reais * 100, vencimento, baixada, projeto: null, parcela: null }
}

// Mesmos valores do protótipo e da 008: saldo de janeiro = 20.330
const CONTAS = [
  { ...conta('r1', 'RECEBER', 'Renata Prado', 6200, '2027-01-10'), contraparte: 'Renata Prado' },
  conta('r2', 'RECEBER', 'Parcela', 9800, '2027-01-15'),
  conta('r3', 'RECEBER', 'Consultório Lume', 5400, '2027-01-20'),
  conta('r4', 'RECEBER', 'Café Miúdo', 5400, '2027-01-08', true),
  conta('p1', 'PAGAR', 'Aluguel do estúdio', 620, '2027-01-05', true),
  conta('p2', 'PAGAR', 'Licença de software', 3000, '2027-01-14'),
  conta('p3', 'PAGAR', 'Plotagem', 2000, '2027-01-25'),
  conta('p4', 'PAGAR', 'Impostos', 850, '2027-01-05'),
  conta('p5', 'PAGAR', 'Seguro', 400, '2027-02-10'),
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
  cot('c4', 'Paulo Brito', 'A_ENVIAR', { prazoOrcamento: '2027-01-11' }),
]

const AVISOS = [
  { tipo: 'NOVA_SOLICITACAO', cotacaoId: 'c3', solicitante: 'Otávio Reis', dia: null, quando: COTACOES[2].criadoEm },
  { tipo: 'ORCAMENTO_A_VENCER', cotacaoId: 'c1', solicitante: 'Lia Fontes', dia: '2027-01-14', quando: '2027-01-14' },
  { tipo: 'NOVA_SOLICITACAO', cotacaoId: 'c2', solicitante: 'Marina Couto', dia: null, quando: COTACOES[1].criadoEm },
  // mesmo pedido com dois avisos: aparece uma vez, como atrasado
  { tipo: 'ORCAMENTO_ATRASADO', cotacaoId: 'c4', solicitante: 'Paulo Brito', dia: '2027-01-11', quando: '2027-01-11' },
  { tipo: 'NOVA_SOLICITACAO', cotacaoId: 'c4', solicitante: 'Paulo Brito', dia: null, quando: '2027-01-01' },
]

function tarefa(id: string, titulo: string, dia: string | null, concluida = false) {
  return { id, titulo, dia, concluida, projeto: null }
}

const TAREFAS = [
  tarefa('t1', 'Mandar fotos', '2027-01-08'),
  tarefa('t2', 'Montar painel', '2027-01-15'),
  tarefa('t3', 'Enviar ata', '2027-01-05', true),
]

const PROJETOS = [
  { id: 'j1', nome: 'Casa Jatobá', prazo: '2027-01-29', areaM2: 180, marcoRotulo: 'Entrega', etapa: 'EXECUTIVO', cliente: { id: 'k1', nome: 'Helena Moura', email: null, telefone: null } },
  { id: 'j2', nome: 'Apartamento 82', prazo: '2027-01-05', areaM2: 90, marcoRotulo: 'Entrega', etapa: 'ANTEPROJETO', cliente: { id: 'k2', nome: 'Renata Prado', email: null, telefone: null } },
  { id: 'j3', nome: 'Café Miúdo', prazo: '2027-01-02', areaM2: 60, marcoRotulo: 'Entrega', etapa: 'OBRA', cliente: { id: 'k3', nome: 'Café Miúdo Ltda', email: null, telefone: null } },
  { id: 'j4', nome: 'Consultório Lume', prazo: '2027-03-10', areaM2: 70, marcoRotulo: 'Entrega', etapa: 'BRIEFING', cliente: { id: 'k4', nome: 'Lume', email: null, telefone: null } },
]

const AGENDA = {
  compromissos: [
    { id: 'm2', titulo: 'Renata Prado', tipo: 'REUNIAO', dia: '2027-01-13', inicio: '14:00', fim: '15:00', local: 'Escritório', projeto: { id: 'j2', nome: 'Apartamento 82' } },
    { id: 'm1', titulo: 'Visita ao Café Miúdo', tipo: 'VISITA', dia: '2027-01-13', inicio: '09:00', fim: '10:00', projeto: { id: 'j3', nome: 'Café Miúdo' } },
  ],
  prazos: [{ projetoId: 'j2', projetoNome: 'Apartamento 82', etapa: 'ANTEPROJETO', dia: '2027-01-13' }],
  orcamentos: [{ cotacaoId: 'c1', solicitante: 'Lia Fontes', dia: '2027-01-13' }],
}

type Opcoes = {
  usuario?: typeof TITULAR
  contas?: unknown
  cotacoes?: unknown
  avisos?: unknown
  tarefas?: unknown
  projetos?: unknown
  agenda?: unknown
  falhar?: Set<string>
}

async function preparar(page: Page, o: Opcoes = {}) {
  const chamadas: string[] = []
  const falhar = o.falhar ?? new Set<string>()
  await page.clock.setFixedTime(AGORA)
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: o.usuario ?? TITULAR }))
  const rota = (padrao: string, nome: string, dados: unknown) =>
    page.route(padrao, (route) => {
      chamadas.push(nome)
      if (falhar.has(nome)) return route.fulfill({ status: 500, json: { erro: 'falha' } })
      return route.fulfill({ status: 200, json: dados })
    })
  await rota('**/api/agenda?*', 'agenda', o.agenda ?? AGENDA)
  await rota('**/api/tarefas', 'tarefas', o.tarefas ?? TAREFAS)
  await rota('**/api/projetos', 'projetos', o.projetos ?? PROJETOS)
  await rota('**/api/avisos', 'avisos', o.avisos ?? AVISOS)
  await rota('**/api/cotacoes', 'cotacoes', o.cotacoes ?? COTACOES)
  await rota('**/api/contas', 'contas', o.contas ?? CONTAS)
  return { chamadas, falhar }
}

test.describe('computador', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('titular: Precisa de você ordena os cinco tipos, sem repetir pedido, com links', async ({ page }) => {
    await preparar(page)
    await page.goto('/painel')
    await expect(page.getByRole('heading', { name: 'Quarta, 13 de janeiro' })).toBeVisible()
    const bloco = page.getByRole('region', { name: 'Precisa de você' })
    const itens = bloco.getByRole('listitem')
    await expect(itens).toHaveCount(7)
    const textos = await itens.allInnerTexts()
    const ordem = [
      'Orçamento de Paulo Brito atrasado',
      'Enviar orçamento para Lia Fontes',
      'Impostos a pagar em atraso',
      'Parcela de Renata Prado em atraso',
      'Mandar fotos',
      'Marina Couto pediu uma cotação',
      'Otávio Reis pediu uma cotação',
    ]
    ordem.forEach((t, i) => expect(textos[i]).toContain(t))
    expect(textos[0]).toContain('Venceu em 11 jan')
    expect(textos[2]).toContain('Venceu em 5 jan')
    expect(textos[3]).toContain('Venceu em 10 jan')
    expect(textos[3]).toContain('R$ 6.200')
    expect(textos[1]).toContain('Vence amanhã · Reforma Lia Fontes, 100 m²')
    expect(textos[4]).toContain('Atrasada desde 8 jan')
    expect(textos[5]).toContain('Chegou há')
    expect(textos[6]).toContain('Chegou ontem')
    expect(textos.filter((t) => t.includes('Paulo Brito'))).toHaveLength(1)
    await expect(bloco.getByRole('link', { name: 'Ver conta' }).first()).toHaveAttribute('href', '/financeiro?mes=2027-01&aba=pagar')
    await expect(bloco.getByRole('link', { name: 'Ver conta' }).nth(1)).toHaveAttribute('href', '/financeiro?mes=2027-01&aba=receber')
    await expect(bloco.getByRole('link', { name: 'Ver tarefas' })).toHaveAttribute('href', '/tarefas')
    await expect(bloco.getByRole('link', { name: 'Montar orçamento' }).first()).toHaveAttribute('href', '/cotacoes/c4')
    await expect(bloco.getByRole('link', { name: 'Ver pedido' }).first()).toHaveAttribute('href', '/cotacoes/c2')
  })

  test('mais de 8 itens mostra 8 e Ver mais N', async ({ page }) => {
    const muitas = Array.from({ length: 6 }, (_, i) => tarefa(`x${i}`, `Atrasada ${i}`, `2027-01-0${i + 1}`))
    await preparar(page, { tarefas: muitas })
    await page.goto('/painel')
    const bloco = page.getByRole('region', { name: 'Precisa de você' })
    await expect(bloco.getByRole('listitem')).toHaveCount(8)
    await bloco.getByRole('button', { name: 'Ver mais 4' }).click()
    await expect(bloco.getByRole('listitem')).toHaveCount(12)
    await expect(bloco.getByRole('button', { name: /Ver mais/ })).toHaveCount(0)
  })

  test('Hoje lista compromissos por horário, prazos e orçamentos, cada um com seu link', async ({ page }) => {
    await preparar(page)
    await page.goto('/painel')
    const bloco = page.getByRole('region', { name: 'Hoje' })
    const itens = bloco.getByRole('listitem')
    await expect(itens).toHaveCount(4)
    const textos = await itens.allInnerTexts()
    expect(textos[0]).toContain('09:00')
    expect(textos[0]).toContain('Visita ao Café Miúdo')
    expect(textos[0]).toContain('Café Miúdo')
    expect(textos[1]).toContain('14:00')
    expect(textos[1]).toContain('Escritório') // local vence o projeto
    expect(textos[1]).not.toContain('Apartamento 82')
    expect(textos[2]).toContain('Apartamento 82')
    expect(textos[3]).toContain('Lia Fontes')
    await expect(bloco.getByRole('link', { name: /Visita ao Café/ })).toHaveAttribute('href', '/agenda/compromissos/m1')
    await expect(bloco.getByRole('link', { name: /Apartamento 82/ })).toHaveAttribute('href', '/projetos/j2')
    await expect(bloco.getByRole('link', { name: /Lia Fontes/ })).toHaveAttribute('href', '/cotacoes/c1')
    await bloco.getByRole('link', { name: 'Ver a semana' }).click()
    await expect(page).toHaveURL(/\/agenda$/)
  })

  test('indicadores batem com as telas de origem, saldo de janeiro 20.330', async ({ page }) => {
    await preparar(page)
    await page.goto('/painel')
    const ind = page.getByRole('region', { name: 'Indicadores' })
    await expect(ind.getByRole('link', { name: 'Projetos ativos: 4' })).toContainText('1 em obra')
    await expect(ind.getByRole('link', { name: 'Orçamentos a enviar: 2' })).toContainText('2 pedidos novos')
    const receber = ind.getByRole('link', { name: /A receber em janeiro/ })
    await expect(receber).toContainText('R$ 21.400')
    await expect(receber).toContainText('R$ 6.200 em atraso')
    await expect(ind.getByRole('link', { name: /Saldo previsto do mês/ })).toContainText('R$ 20.330')
    await expect(ind.getByRole('link', { name: /Saldo previsto do mês/ })).toContainText('Contando os R$ 6.200 em atraso')
    await expect(ind.getByRole('link', { name: 'Projetos ativos: 4' })).toHaveAttribute('href', '/projetos')
    await expect(ind.getByRole('link', { name: /Orçamentos a enviar/ })).toHaveAttribute('href', '/cotacoes')
    await expect(receber).toHaveAttribute('href', '/financeiro?mes=2027-01&aba=receber')
  })

  test('C4: sem atraso os indicadores dizem Nada em atraso e Se tudo for pago em dia', async ({ page }) => {
    await preparar(page, { contas: CONTAS.filter((c) => c.id !== 'r1' && c.id !== 'p4'), avisos: [] })
    await page.goto('/painel')
    const ind = page.getByRole('region', { name: 'Indicadores' })
    await expect(ind.getByRole('link', { name: /A receber em janeiro/ })).toContainText('Nada em atraso')
    await expect(ind.getByRole('link', { name: /Saldo previsto do mês/ })).toContainText('Se tudo for pago em dia')
  })

  test('C4: atraso de outro mês entra em "A receber" e não no Saldo do mês', async ({ page }) => {
    const antiga = conta('r0', 'RECEBER', 'Antiga', 1000, '2026-12-20')
    await preparar(page, { contas: [antiga, ...CONTAS.filter((c) => c.id !== 'r1')] })
    await page.goto('/painel')
    const ind = page.getByRole('region', { name: 'Indicadores' })
    await expect(ind.getByRole('link', { name: /A receber em janeiro/ })).toContainText('R$ 1.000 em atraso')
    await expect(ind.getByRole('link', { name: /Saldo previsto do mês/ })).toContainText('Se tudo for pago em dia')
  })

  test('Projetos em andamento: até 5 por prazo, atrasado fora de Obra, Ver todos', async ({ page }) => {
    await preparar(page)
    await page.goto('/painel')
    const bloco = page.getByRole('region', { name: 'Projetos em andamento' })
    const cartoes = bloco.locator('ul.projetos-linhas > li')
    await expect(cartoes).toHaveCount(4)
    const textos = await cartoes.allInnerTexts()
    expect(textos[0]).toContain('Café Miúdo')
    expect(textos[0]).not.toContain('atrasado') // em Obra
    expect(textos[1]).toContain('Apartamento 82')
    expect(textos[1]).toContain('atrasado')
    await expect(bloco.getByRole('link', { name: /Casa Jatobá/ })).toHaveAttribute('href', '/projetos/j1')
    // C5: etapa, faixa de cinco passos (feitos, atual, a fazer) e próximo marco
    const jatoba = cartoes.filter({ hasText: 'Casa Jatobá' })
    await expect(jatoba).toContainText('Executivo')
    await expect(jatoba).toContainText('Entrega 29 jan')
    const faixa = jatoba.locator('ol.faixa-mini > li')
    await expect(faixa).toHaveCount(5)
    await expect(jatoba.locator('ol.faixa-mini > li.faixa-feita')).toHaveCount(3)
    await expect(jatoba.locator('ol.faixa-mini > li.faixa-atual')).toHaveCount(1)
    await expect(jatoba.locator('ol.faixa-mini')).toHaveAttribute('aria-label', 'Executivo')
    await expect(bloco.getByRole('link', { name: 'Ver todos' })).toHaveAttribute('href', '/projetos')
    await jatoba.getByRole('link').click()
    await expect(page).toHaveURL(/\/projetos\/j1$/)
  })

  test('C3: projeto sem prazo e sem área vai para o fim, sem atraso', async ({ page }) => {
    const sem = { ...PROJETOS[0], id: 'j9', nome: 'Sem data', prazo: null, areaM2: null }
    await preparar(page, { projetos: [sem, ...PROJETOS] })
    await page.goto('/painel')
    const cartoes = page.getByRole('region', { name: 'Projetos em andamento' }).locator('ul.projetos-linhas > li')
    await expect(cartoes).toHaveCount(5)
    const textos = await cartoes.allInnerTexts()
    expect(textos[4]).toContain('Sem data')
    expect(textos[4]).toContain('Sem prazo definido')
    expect(textos[4]).not.toContain('atrasado')
  })

  test('mais de 5 projetos mostra só 5', async ({ page }) => {
    const seis = Array.from({ length: 6 }, (_, i) => ({ ...PROJETOS[0], id: `z${i}`, nome: `Obra ${i}`, prazo: `2027-02-0${i + 1}` }))
    await preparar(page, { projetos: seis })
    await page.goto('/painel')
    await expect(page.getByRole('region', { name: 'Projetos em andamento' }).locator('ul.projetos-linhas > li')).toHaveCount(5)
  })

  test('vazio nos três blocos', async ({ page }) => {
    await preparar(page, {
      avisos: [],
      contas: [],
      tarefas: [],
      cotacoes: [],
      projetos: [],
      agenda: { compromissos: [], prazos: [], orcamentos: [] },
    })
    await page.goto('/painel')
    await expect(page.getByText(/Nada esperando decisão/)).toBeVisible()
    await expect(page.getByText('Nada na agenda de hoje')).toBeVisible()
    await expect(page.getByText('Nenhum projeto em andamento')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Projetos ativos: 0' })).toContainText('0 em obra')
  })

  test('uma API falha: só o bloco dela mostra erro e Tentar de novo funciona', async ({ page }) => {
    const { falhar } = await preparar(page, { falhar: new Set(['agenda']) })
    await page.goto('/painel')
    const hoje = page.getByRole('region', { name: 'Hoje' })
    await expect(hoje.getByText('Não foi possível carregar')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Precisa de você' }).getByRole('listitem')).toHaveCount(7)
    await expect(page.getByRole('region', { name: 'Projetos em andamento' }).locator('ul.projetos-linhas > li')).toHaveCount(4)
    falhar.clear()
    await hoje.getByRole('button', { name: 'Tentar de novo' }).click()
    await expect(hoje.getByRole('listitem')).toHaveCount(4)
    await expect(hoje.getByText('Não foi possível carregar')).toHaveCount(0)
  })

  test('contas falhando deixa a lista incompleta, sem os itens de conta', async ({ page }) => {
    await preparar(page, { falhar: new Set(['contas']) })
    await page.goto('/painel')
    const bloco = page.getByRole('region', { name: 'Precisa de você' })
    await expect(bloco.getByText('Lista incompleta')).toBeVisible()
    await expect(bloco.getByText(/a pagar em atraso/)).toHaveCount(0)
    await expect(bloco.getByText('Mandar fotos')).toBeVisible()
    const ind = page.getByRole('region', { name: 'Indicadores' })
    await expect(ind.getByRole('link', { name: 'Projetos ativos: 4' })).toBeVisible()
    await expect(ind.getByText('Não foi possível carregar')).toHaveCount(2)
  })

  test('recarrega quando a aba volta a ficar visível', async ({ page }) => {
    const { chamadas } = await preparar(page)
    await page.goto('/painel')
    await expect(page.getByRole('region', { name: 'Hoje' }).getByRole('listitem')).toHaveCount(4)
    const antes = chamadas.filter((c) => c === 'tarefas').length
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await expect.poll(() => chamadas.filter((c) => c === 'tarefas').length).toBeGreaterThan(antes)
  })

  test('na recarga ao voltar para a aba os dados anteriores continuam na tela', async ({ page }) => {
    await preparar(page)
    await page.goto('/painel')
    const hoje = page.getByRole('region', { name: 'Hoje' })
    const precisa = page.getByRole('region', { name: 'Precisa de você' })
    await expect(hoje.getByRole('listitem')).toHaveCount(4)
    await expect(precisa.getByRole('listitem')).toHaveCount(7)
    let liberar!: () => void
    const segurar = new Promise<void>((r) => (liberar = r))
    let pedidos = 0
    for (const padrao of ['**/api/agenda?*', '**/api/tarefas', '**/api/contas', '**/api/avisos']) {
      await page.route(padrao, async (route) => {
        pedidos++
        await segurar
        await route.fallback()
      })
    }
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await expect.poll(() => pedidos).toBeGreaterThanOrEqual(4)
    await expect(hoje.getByRole('listitem')).toHaveCount(4)
    await expect(precisa.getByRole('listitem')).toHaveCount(7)
    await expect(page.getByText('Carregando...')).toHaveCount(0)
    liberar()
    await expect(hoje.getByRole('listitem')).toHaveCount(4)
  })

  test('equipe vê tarefas, agenda e Projetos ativos, e nenhuma chamada de cotações, avisos ou contas', async ({ page }) => {
    const { chamadas } = await preparar(page, {
      usuario: EQUIPE,
      agenda: { ...AGENDA, orcamentos: [] },
    })
    await page.goto('/painel')
    const precisa = page.getByRole('region', { name: 'Precisa de você' })
    await expect(precisa.getByRole('listitem')).toHaveCount(1)
    await expect(precisa).toContainText('Mandar fotos')
    await expect(page.getByRole('region', { name: 'Hoje' }).getByRole('listitem')).toHaveCount(3)
    const ind = page.getByRole('region', { name: 'Indicadores' })
    await expect(ind.getByRole('link', { name: 'Projetos ativos: 4' })).toBeVisible()
    await expect(ind.getByRole('link')).toHaveCount(1)
    await expect(page.getByText(/Saldo previsto|A receber|Orçamentos a enviar/)).toHaveCount(0)
    expect(chamadas.filter((c) => ['cotacoes', 'avisos', 'contas'].includes(c))).toEqual([])
  })
})

test.describe('C1b equipe', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('equipe vê tarefa e Agente terminou no painel e no sino, sem chamar contas, avisos nem cotações', async ({ page }) => {
    const { chamadas } = await preparar(page, { usuario: EQUIPE, agenda: { ...AGENDA, orcamentos: [] } })
    await page.route('**/api/estudio', (route) =>
      route.fulfill({
        status: 200,
        json: {
          ligado: true,
          sugestoes: {},
          trabalhos: [
            { id: 'w1', agente: 'revisao-de-executivos', titulo: 'Revisar pranchas', estado: 'PRONTO', passo: null, erro: null, temResultado: true, projeto: { id: 'j1', nome: 'Casa Jatobá' } },
          ],
        },
      }),
    )
    await page.goto('/painel')
    const precisa = page.getByRole('region', { name: 'Precisa de você' })
    await expect(precisa.getByRole('listitem')).toHaveCount(2)
    await expect(precisa).toContainText('Mandar fotos')
    await expect(precisa).toContainText('Agente terminou')
    const doPainel = await precisa.getByRole('listitem').allInnerTexts()
    await expect(page.getByRole('button', { name: 'Avisos, 2 novos' })).toBeVisible()
    await page.getByRole('button', { name: /^Avisos/ }).click()
    const lateral = page.getByRole('dialog', { name: 'Avisos' }).locator('li')
    await expect(lateral).toHaveCount(2)
    expect(await lateral.allInnerTexts()).toEqual(doPainel)
    expect(chamadas.filter((c) => ['cotacoes', 'avisos', 'contas'].includes(c))).toEqual([])
  })
})

test.describe('C6 computador largo', () => {
  test.use({ viewport: { width: 1600, height: 900 } })

  test('conteúdo de 1240 px, blocos lado a lado e quatro indicadores em linha', async ({ page }) => {
    await preparar(page)
    await page.goto('/painel')
    await expect(page.getByRole('region', { name: 'Projetos em andamento' }).locator('ul.projetos-linhas > li')).toHaveCount(4)
    const largura = await page.locator('main.conteudo').evaluate((el) => {
      const e = getComputedStyle(el)
      return el.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight)
    })
    expect(largura).toBe(1240)
    const caixa = async (nome: string) => (await page.getByRole('region', { name: nome }).boundingBox())!
    const precisa = await caixa('Precisa de você')
    const hoje = await caixa('Hoje')
    expect(Math.abs(precisa.y - hoje.y)).toBeLessThan(2)
    expect(hoje.x).toBeGreaterThan(precisa.x + precisa.width - 1)
    const ys = await page.getByRole('region', { name: 'Indicadores' }).getByRole('link').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().y)))
    expect(ys).toHaveLength(4)
    expect(new Set(ys).size).toBe(1)
  })
})

test.describe('celular', () => {
  test.use({ viewport: { width: 390, height: 780 } })

  test('blocos empilhados e sem rolagem horizontal', async ({ page }) => {
    await preparar(page)
    await page.goto('/painel')
    await expect(page.getByRole('region', { name: 'Projetos em andamento' }).locator('ul.projetos-linhas > li')).toHaveCount(4)
    const [largura, janela] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
    expect(largura).toBeLessThanOrEqual(janela)
    // C6: ação de cada pendência visível, abaixo do texto e clicável
    const primeiro = page.getByRole('region', { name: 'Precisa de você' }).getByRole('listitem').first()
    const texto = (await primeiro.locator('.painel-texto').boundingBox())!
    const acao = primeiro.getByRole('link')
    await expect(acao).toBeVisible()
    expect((await acao.boundingBox())!.y).toBeGreaterThan(texto.y + texto.height - 1)
    await acao.click()
    await expect(page).toHaveURL(/\/cotacoes\/c4$/)
    await page.goBack()
    const topo = async (nome: string) => (await page.getByRole('region', { name: nome }).boundingBox())!.y
    expect(await topo('Precisa de você')).toBeLessThan(await topo('Hoje'))
    expect(await topo('Hoje')).toBeLessThan(await topo('Indicadores'))
    expect(await topo('Indicadores')).toBeLessThan(await topo('Projetos em andamento'))
  })
})
