import { expect, test, type Page } from '@playwright/test'

const TITULAR = {
  id: '1',
  nome: 'Ana',
  email: 'ana@studio.com',
  papel: 'TITULAR',
  escritorio: 'Studio Teste',
}
const SEMANA = '2027-03-08'

type Comp = {
  id: string
  titulo: string
  tipo: string
  dia: string
  inicio: string
  fim: string
  projeto: { id: string; nome: string } | null
}

function comp(id: string, titulo: string, dia: string, inicio = '09:00', fim = '10:30', projeto: Comp['projeto'] = null): Comp {
  return { id, titulo, tipo: 'REUNIAO', dia, inicio, fim, projeto }
}

const PROJETO = {
  id: 'p1',
  nome: 'Casa Alfa',
  prazo: '2027-03-10',
  areaM2: 100,
  etapa: 'OBRA',
  cliente: { id: 'c1', nome: 'Maria', email: null, telefone: null },
}

type Estado = {
  compromissos: Comp[]
  prazos: unknown[]
  patch: 'ok' | 'erro' | '404'
  gravados: unknown[]
}

// Servidor falso: guarda os compromissos e responde os endereços da agenda.
async function servidor(page: Page, compromissos: Comp[] = [], prazos: unknown[] = []): Promise<Estado> {
  const e: Estado = { compromissos, prazos, patch: 'ok', gravados: [] }
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: TITULAR }))
  await page.route('**/api/projetos', (route) => route.fulfill({ status: 200, json: [PROJETO] }))
  await page.route('**/api/avisos', (route) => route.fulfill({ status: 200, json: [] }))
  await page.route('**/api/agenda?*', (route) => {
    const u = new URL(route.request().url())
    const de = u.searchParams.get('de')!
    const ate = u.searchParams.get('ate')!
    return route.fulfill({
      status: 200,
      json: {
        compromissos: e.compromissos.filter((c) => c.dia >= de && c.dia <= ate),
        prazos: e.prazos.filter((p) => (p as { dia: string }).dia >= de && (p as { dia: string }).dia <= ate),
      },
    })
  })
  await page.route('**/api/compromissos', async (route) => {
    const corpo = route.request().postDataJSON()
    e.gravados.push(corpo)
    if (!corpo.titulo.trim())
      return route.fulfill({
        status: 400,
        json: {
          erro: 'invalido',
          campos: { titulo: 'Informe o título (até 120 caracteres)' },
        },
      })
    const novo = {
      ...comp('n1', corpo.titulo, corpo.dia, corpo.inicio, corpo.fim),
      tipo: corpo.tipo,
      projeto: corpo.projetoId ? { id: corpo.projetoId, nome: 'Casa Alfa' } : null,
    }
    e.compromissos.push(novo)
    return route.fulfill({ status: 201, json: novo })
  })
  await page.route(/\/api\/compromissos\/[^/]+\/dia$/, (route) => {
    if (e.patch === 'erro') return route.fulfill({ status: 500, json: {} })
    if (e.patch === '404') return route.fulfill({ status: 404, json: { erro: 'compromisso_nao_encontrado' } })
    const id = route.request().url().split('/').slice(-2)[0]
    const c = e.compromissos.find((x) => x.id === id)!
    Object.assign(c, route.request().postDataJSON())
    return route.fulfill({ status: 200, json: c })
  })
  await page.route(/\/api\/compromissos\/[^/]+$/, (route) => {
    const id = route.request().url().split('/').pop()!
    const c = e.compromissos.find((x) => x.id === id)
    const m = route.request().method()
    if (!c)
      return route.fulfill({
        status: 404,
        json: { erro: 'compromisso_nao_encontrado' },
      })
    if (m === 'GET') return route.fulfill({ status: 200, json: c })
    if (m === 'DELETE') {
      e.compromissos = e.compromissos.filter((x) => x.id !== id)
      return route.fulfill({ status: 204 })
    }
    const corpo = route.request().postDataJSON()
    e.gravados.push(corpo)
    Object.assign(c, {
      titulo: corpo.titulo,
      tipo: corpo.tipo,
      dia: corpo.dia,
      inicio: corpo.inicio,
      fim: corpo.fim,
      local: corpo.local,
    })
    return route.fulfill({ status: 200, json: c })
  })
  return e
}

const prazoCasa = {
  projetoId: 'p1',
  projetoNome: 'Casa Alfa',
  etapa: 'OBRA',
  dia: '2027-03-10',
}

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 800 }],
  ['celular', { width: 390, height: 800 }],
] as const) {
  test.describe(`semana da agenda no ${nome}`, () => {
    test.use({ viewport })

    test('semana vazia mostra Nada marcado e "Novo compromisso" abre o Novo nesse tipo', async ({ page }) => {
      await servidor(page)
      await page.goto(`/agenda?semana=${SEMANA}`)
      await expect(page.getByRole('heading', { name: '8 a 12 de março' })).toBeVisible()
      await expect(page.getByText('Nada marcado')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Novo', exact: true })).toBeVisible()
      await expect(page.getByRole('region')).toHaveCount(5)
      await expect(page.getByRole('region', { name: /^(Sábado|Domingo)/ })).toHaveCount(0)
      await page.getByRole('button', { name: 'Novo compromisso' }).click()
      await expect(page.getByRole('dialog', { name: 'Novo' }).getByLabel('O que é')).toHaveValue('COMPROMISSO')
    })

    test('com itens: prazo antes, horário ordenado, sem rolagem horizontal', async ({ page }) => {
      await servidor(
        page,
        [
          comp('a', 'Tarde', '2027-03-10', '14:00', '15:00'),
          comp('b', 'Cedo', '2027-03-10', '09:00', '10:00', {
            id: 'p1',
            nome: 'Casa Alfa',
          }),
        ],
        [prazoCasa],
      )
      await page.goto(`/agenda?semana=${SEMANA}`)
      const quarta = page.getByRole('region', { name: 'Quarta, 10' })
      const itens = quarta.locator('a, button.item-agenda')
      await expect(itens).toHaveCount(3)
      await expect(itens.nth(0)).toHaveText('Prazo Obra, Casa Alfa')
      await expect(itens.nth(1)).toContainText('Cedo')
      await expect(itens.nth(1)).toContainText(nome === 'computador' ? '09:00 às 10:00 · Reunião' : '09:00')
      await expect(itens.nth(2)).toContainText('Tarde')
      await expect(page.getByText('Nada marcado')).toHaveCount(0)
      const largura = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
      expect(largura[0]).toBeLessThanOrEqual(largura[1])
    })

    test('prazo abre o projeto', async ({ page }) => {
      await servidor(page, [], [prazoCasa])
      await page.route('**/api/projetos/p1', (route) => route.fulfill({ status: 200, json: PROJETO }))
      await page.goto(`/agenda?semana=${SEMANA}`)
      await page.getByRole('link', { name: /Prazo Obra, Casa Alfa/ }).click()
      await expect(page).toHaveURL(/\/projetos\/p1$/)
      await expect(page.getByRole('heading', { name: 'Casa Alfa' })).toBeVisible()
    })

    test('navega entre semanas e volta para hoje', async ({ page }) => {
      await servidor(page, [comp('a', 'Na outra', '2027-03-16')])
      await page.goto(`/agenda?semana=${SEMANA}`)
      await expect(page.getByText('Na outra')).toHaveCount(0)
      await page.getByRole('button', { name: 'Próxima' }).click()
      await expect(page.getByRole('heading', { name: '15 a 19 de março' })).toBeVisible()
      await expect(page.getByText('Na outra')).toBeVisible()
      await page.getByRole('button', { name: 'Anterior' }).click()
      await page.getByRole('button', { name: 'Anterior' }).click()
      await expect(page.getByRole('heading', { name: '1 a 5 de março' })).toBeVisible()
      await page.getByRole('button', { name: 'Hoje' }).click()
      await expect(page.getByRole('region').filter({ hasText: '(hoje)' })).toHaveCount(1)
    })

    test('falha do servidor mostra a mensagem geral', async ({ page }) => {
      await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: TITULAR }))
      await page.route('**/api/agenda?*', (route) => route.fulfill({ status: 500, json: {} }))
      await page.goto(`/agenda?semana=${SEMANA}`)
      await expect(page.getByRole('alert')).toHaveText('Algo deu errado. Tente de novo')
    })
  })
}

test.describe('fim de semana e grade (C2, C3)', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('sábado e domingo só aparecem com compromisso ou prazo', async ({ page }) => {
    await servidor(page, [comp('a', 'No sábado', '2027-03-13')], [{ ...prazoCasa, dia: '2027-03-14' }])
    await page.goto(`/agenda?semana=${SEMANA}`)
    await expect(page.getByRole('region')).toHaveCount(7)
    await expect(page.getByRole('region', { name: 'Sábado, 13' })).toContainText('No sábado')
    await expect(page.getByRole('region', { name: 'Domingo, 14' })).toContainText('Prazo Obra, Casa Alfa')
    await expect(page.getByRole('heading', { name: '8 a 12 de março' })).toBeVisible()
  })

  test('grade das 8 às 17 sem compromissos fora do intervalo', async ({ page }) => {
    await servidor(page, [comp('a', 'Reunião', '2027-03-09')])
    await page.goto(`/agenda?semana=${SEMANA}`)
    await expect(page.locator('.horas span')).toHaveText(['8 h', '9 h', '10 h', '11 h', '12 h', '13 h', '14 h', '15 h', '16 h', '17 h'])
    await expect(page.getByRole('button', { name: /Reunião/ })).toContainText('09:00 às 10:30 · Reunião')
  })
})

test.describe('dia de hoje', () => {
  test('é destacado e marcado', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-03-10T12:00:00'))
    await servidor(page)
    await page.goto('/agenda')
    const hoje = page.getByRole('region', { name: 'Quarta, 10' })
    await expect(hoje).toContainText('(hoje)')
    await expect(hoje).toHaveClass(/dia-hoje/)
  })
})

test.describe('criar, editar e excluir', () => {
  test.use({ viewport: { width: 390, height: 800 } })

  test('cria pelo Novo, com projeto e local, e aparece na semana do dia escolhido', async ({ page }) => {
    const s = await servidor(page)
    await page.goto(`/agenda?semana=${SEMANA}`)
    await page.getByRole('button', { name: 'Novo', exact: true }).click()
    const janela = page.getByRole('dialog', { name: 'Novo' })
    await expect(janela.getByLabel('O que é')).toHaveValue('COMPROMISSO')
    await janela.getByLabel('Com quem ou sobre o quê').fill('Reunião com cliente')
    await janela.getByLabel('Tipo').selectOption('VISITA')
    await janela.getByLabel('Dia').fill('2027-03-24')
    await janela.getByLabel('Hora').fill('14:00')
    await janela.getByLabel('Local (opcional)').fill('Rua das Flores, 10')
    await janela.getByLabel('Projeto').selectOption('p1')
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(page).toHaveURL(/semana=2027-03-22/)
    await expect(page.getByText('Reunião com cliente')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Quarta, 24' })).toContainText('14:00Reunião com clienteObra')
    await expect(page.getByRole('status').filter({ hasText: 'Salvo' })).toBeVisible()
    expect(s.gravados[0]).toEqual({
      titulo: 'Reunião com cliente',
      tipo: 'VISITA',
      dia: '2027-03-24',
      inicio: '14:00',
      fim: '15:00',
      projetoId: 'p1',
      local: 'Rua das Flores, 10',
    })
  })

  test('Novo sem projeto manda projetoId nulo, erro de campo aparece e a rota antiga não cria', async ({ page }) => {
    const s = await servidor(page)
    await page.goto('/agenda/compromissos/novo?dia=2027-03-09')
    await expect(page.getByRole('heading', { name: 'Compromisso não encontrado' })).toBeVisible()
    await page.goto(`/agenda?semana=${SEMANA}`)
    await page.getByRole('button', { name: 'Novo', exact: true }).click()
    const janela = page.getByRole('dialog', { name: 'Novo' })
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(janela.getByText('Informe com quem ou sobre o quê (até 120 caracteres)')).toBeVisible()
    expect(s.gravados).toHaveLength(0)
    await janela.getByLabel('Com quem ou sobre o quê').fill('Visita')
    await janela.getByLabel('Dia').fill('2027-03-09')
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(page).toHaveURL(/\/agenda\?semana=2027-03-08/)
    expect((s.gravados[0] as { projetoId: unknown }).projetoId).toBeNull()
    expect((s.gravados[0] as { local?: unknown }).local).toBeUndefined()
  })

  test('edita mudando o dia pelo campo de data, horário se mantém', async ({ page }) => {
    const s = await servidor(page, [comp('a', 'Reunião', '2027-03-09', '10:00', '11:00')])
    await page.goto(`/agenda?semana=${SEMANA}`)
    await page.getByRole('button', { name: /Reunião/ }).click()
    await page.getByRole('link', { name: 'Editar compromisso' }).click()
    await expect(page.getByLabel('Título')).toHaveValue('Reunião')
    await expect(page.getByLabel('Início')).toHaveValue('10:00')
    await page.getByLabel('Dia').fill('2027-03-12')
    await page.getByRole('button', { name: 'Salvar' }).click()
    await expect(page.getByRole('region', { name: 'Sexta, 12' })).toContainText('10:00')
    expect(s.compromissos[0].dia).toBe('2027-03-12')
  })

  test('edição carrega o local, troca e limpa, e o PUT leva o local', async ({ page }) => {
    const s = await servidor(page, [{ ...comp('a', 'Obra', '2027-03-09'), local: 'Rua das Flores, 10' } as Comp])
    await page.goto('/agenda/compromissos/a')
    const campo = page.getByLabel('Local (opcional)')
    await expect(campo).toHaveValue('Rua das Flores, 10')
    await campo.fill('Escritório')
    await page.getByRole('button', { name: 'Salvar' }).click()
    await expect(page).toHaveURL(/\/agenda\?semana=2027-03-08/)
    expect((s.gravados[0] as { local: unknown }).local).toBe('Escritório')
    await page.goto('/agenda/compromissos/a')
    await campo.fill('')
    await page.getByRole('button', { name: 'Salvar' }).click()
    await expect(page).toHaveURL(/\/agenda\?semana=2027-03-08/)
    expect((s.gravados[1] as { local: unknown }).local).toBe('')
  })

  test('exclui com confirmação', async ({ page }) => {
    const s = await servidor(page, [comp('a', 'Reunião', '2027-03-09')])
    await page.goto('/agenda/compromissos/a')
    await page.getByRole('button', { name: 'Excluir' }).click()
    expect(s.compromissos).toHaveLength(1)
    await page.getByRole('button', { name: 'Manter' }).click()
    await page.getByRole('button', { name: 'Excluir' }).click()
    await page.getByRole('button', { name: 'Confirmar exclusão' }).click()
    await expect(page).toHaveURL(/\/agenda\?semana=2027-03-08/)
    expect(s.compromissos).toHaveLength(0)
    await expect(page.getByText('Nada marcado')).toBeVisible()
  })

  test('compromisso inexistente mostra não encontrado', async ({ page }) => {
    await servidor(page)
    await page.goto('/agenda/compromissos/xyz')
    await expect(page.getByRole('heading', { name: 'Compromisso não encontrado' })).toBeVisible()
  })
})

test('cartão Orçamento aparece no dia e abre o pedido', async ({ page }) => {
  await servidor(page)
  await page.route('**/api/agenda?*', (route) =>
    route.fulfill({
      status: 200,
      json: {
        compromissos: [],
        prazos: [],
        orcamentos: [{ cotacaoId: 'c1', solicitante: 'Lia Fontes', dia: '2027-03-10' }],
      },
    }),
  )
  await page.route('**/api/cotacoes', (route) => route.fulfill({ status: 200, json: [] }))
  await page.goto(`/agenda?semana=${SEMANA}`)
  const quarta = page.getByRole('region', { name: 'Quarta, 10' })
  await expect(quarta).toContainText('Prazo Orçamento de Lia Fontes')
  await expect(page.getByText('Nada marcado')).toHaveCount(0)
  await quarta.getByRole('link', { name: /Orçamento/ }).click()
  await expect(page).toHaveURL(/\/cotacoes\/c1$/)
})

test.describe('arrastar no computador', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('muda o dia mantendo o horário', async ({ page }) => {
    const s = await servidor(page, [comp('a', 'Reunião', '2027-03-09', '10:00', '11:00')])
    await page.goto(`/agenda?semana=${SEMANA}`)
    await page.getByRole('button', { name: /Reunião/ }).dragTo(page.getByRole('region', { name: 'Quinta, 11' }), {
      targetPosition: { x: 40, y: 40 },
    })
    const quinta = page.getByRole('region', { name: 'Quinta, 11' })
    await expect(quinta).toContainText('Reunião')
    await expect(quinta).toContainText('10:00 às 11:00')
    await expect(page.getByRole('region', { name: 'Terça, 9' })).not.toContainText('Reunião')
    expect(s.compromissos[0].dia).toBe('2027-03-11')
  })

  test('muda o horário no mesmo dia, com prévia, e o horário junto com o dia', async ({ page }) => {
    const s = await servidor(page, [comp('a', 'Reunião', '2027-03-09', '10:00', '11:00')])
    await page.goto(`/agenda?semana=${SEMANA}`)
    const bloco = page.getByRole('button', { name: /Reunião/ })
    const terca = page.getByRole('region', { name: 'Terça, 9' })
    const pegar = async () => {
      const b = (await bloco.boundingBox())!
      const ponto = { x: b.x + 30, y: b.y + 20 }
      await page.mouse.move(ponto.x, ponto.y)
      await page.mouse.down()
      return ponto
    }

    let p = await pegar()
    await page.mouse.move(p.x, p.y + 50, { steps: 4 })
    await page.mouse.move(p.x, p.y + 137, { steps: 4 })
    await expect(page.locator('.previa-horario')).toHaveText('12:15 às 13:15')
    await page.mouse.up()
    await expect(terca).toContainText('12:15 às 13:15')
    await expect(page.locator('.previa-horario')).toHaveCount(0)
    await expect(page.getByRole('status').filter({ hasText: 'Reunião agora é às 12:15' })).toBeVisible()
    expect(s.compromissos[0]).toMatchObject({ dia: '2027-03-09', inicio: '12:15', fim: '13:15' })

    const quinta = page.getByRole('region', { name: 'Quinta, 11' })
    p = await pegar()
    const x = (await quinta.boundingBox())!.x + 40
    await page.mouse.move(x, p.y, { steps: 4 })
    await page.mouse.move(x, p.y - 60, { steps: 4 })
    await page.mouse.up()
    await expect(quinta).toContainText('11:15 às 12:15')
    await expect(page.getByRole('status').filter({ hasText: 'Reunião agora é quinta, às 11:15' })).toBeVisible()
    expect(s.compromissos[0]).toMatchObject({ dia: '2027-03-11', inicio: '11:15', fim: '12:15' })
  })

  test('falha ao soltar devolve o cartão ao dia de origem', async ({ page }) => {
    const s = await servidor(page, [comp('a', 'Reunião', '2027-03-09')])
    s.patch = 'erro'
    await page.goto(`/agenda?semana=${SEMANA}`)
    await page.getByRole('button', { name: /Reunião/ }).dragTo(page.getByRole('region', { name: 'Quinta, 11' }), {
      targetPosition: { x: 40, y: 40 },
    })
    await expect(page.getByRole('alert')).toHaveText('Algo deu errado. Tente de novo')
    await expect(page.getByRole('region', { name: 'Terça, 9' })).toContainText('Reunião')
    await expect(page.getByRole('region', { name: 'Quinta, 11' })).not.toContainText('Reunião')
  })
})

test.describe('grade de horas no computador', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('posição segue o horário, cruzados dividem a coluna e a grade cresce para caber', async ({ page }) => {
    await servidor(page, [
      comp('a', 'Primeira', '2027-03-10', '09:00', '10:30'),
      comp('b', 'Cruza', '2027-03-10', '10:00', '11:00'),
      comp('c', 'Depois', '2027-03-10', '11:00', '12:00'),
      comp('d', 'Cedo demais', '2027-03-11', '06:30', '07:00'),
    ])
    await page.goto(`/agenda?semana=${SEMANA}`)
    const caixa = async (nome: string) => (await page.getByRole('button', { name: nome }).boundingBox())!
    const [a, b, c, d] = [await caixa('Primeira'), await caixa('Cruza'), await caixa('Depois'), await caixa('Cedo demais')]
    expect(b.y - a.y).toBeCloseTo(60, 0)
    expect(c.y - a.y).toBeCloseTo(120, 0)
    expect(a.y - d.y).toBeCloseTo(150, 0)
    expect(a.height).toBeGreaterThan(80)
    expect(b.x).toBeGreaterThanOrEqual(a.x + a.width)
    expect(c.width).toBeGreaterThan(a.width * 1.8)
    await expect(page.locator('.horas span').first()).toHaveText('6 h')
  })
})

test.describe('janela do compromisso (C5, C8)', () => {
  test.use({ viewport: { width: 1280, height: 800 } })
  const COM_PROJETO = comp('a', 'Visita ao Café', '2027-03-09', '09:00', '10:30', { id: 'p1', nome: 'Casa Alfa' })

  test('abre com os dados, só mostra o projeto quando há, e muda o dia pela janela', async ({ page }) => {
    const s = await servidor(page, [{ ...COM_PROJETO, tipo: 'VISITA', local: 'No local' } as Comp, comp('b', 'Sem projeto', '2027-03-10')])
    await page.goto(`/agenda?semana=${SEMANA}`)
    await page.getByRole('button', { name: /Sem projeto/ }).click()
    const sem = page.getByRole('dialog', { name: 'Sem projeto' })
    await expect(sem).toContainText('09:00 às 10:30')
    await expect(sem.getByRole('link', { name: /^Abrir/ })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: /Visita ao Café/ }).click()
    const janela = page.getByRole('dialog', { name: 'Visita ao Café' })
    await expect(janela).toContainText('9 mar 2027, 09:00 às 10:30')
    await expect(janela).toContainText('Obra, No local')
    await expect(janela.getByRole('link', { name: 'Abrir Casa Alfa' })).toHaveAttribute('href', '/projetos/p1')
    await expect(janela.getByRole('link', { name: 'Editar compromisso' })).toHaveAttribute('href', '/agenda/compromissos/a')
    await janela.getByLabel('Mudar para outro dia').selectOption('2027-03-11')
    await expect(janela).toHaveCount(0)
    await expect(page.getByRole('status').filter({ hasText: 'Visita ao Café agora é quinta' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Quinta, 11' })).toContainText('Visita ao Café')
    expect(s.compromissos[0].dia).toBe('2027-03-11')
  })

  test('Esc, clique fora e Fechar fecham e o foco volta ao compromisso', async ({ page }) => {
    await servidor(page, [COM_PROJETO])
    await page.goto(`/agenda?semana=${SEMANA}`)
    const bloco = page.getByRole('button', { name: /Visita ao Café/ })
    const janela = page.getByRole('dialog', { name: 'Visita ao Café' })
    await bloco.click()
    await page.keyboard.press('Escape')
    await expect(janela).toHaveCount(0)
    await expect(bloco).toBeFocused()
    await bloco.click()
    await page.mouse.click(5, 5)
    await expect(janela).toHaveCount(0)
    await expect(bloco).toBeFocused()
    await bloco.click()
    await janela.getByRole('button', { name: 'Fechar' }).click()
    await expect(janela).toHaveCount(0)
    await expect(bloco).toBeFocused()
  })

  test('falha 500 mostra erro e não move; 404 avisa e recarrega', async ({ page }) => {
    const s = await servidor(page, [COM_PROJETO])
    s.patch = 'erro'
    await page.goto(`/agenda?semana=${SEMANA}`)
    await page.getByRole('button', { name: /Visita ao Café/ }).click()
    await page.getByLabel('Mudar para outro dia').selectOption('2027-03-11')
    await expect(page.getByRole('alert')).toHaveText('Algo deu errado. Tente de novo')
    await expect(page.getByRole('region', { name: 'Terça, 9' })).toContainText('Visita ao Café')
    s.patch = '404'
    s.compromissos.length = 0
    await page.getByRole('button', { name: /Visita ao Café/ }).click()
    await page.getByLabel('Mudar para outro dia').selectOption('2027-03-11')
    await expect(page.getByRole('alert')).toHaveText('Compromisso não encontrado')
    await expect(page.getByRole('button', { name: /Visita ao Café/ })).toHaveCount(0)
  })

  test('arrastar destaca a coluna e mostra o aviso ao soltar (C6)', async ({ page }) => {
    await servidor(page, [comp('a', 'Reunião', '2027-03-09', '10:00', '11:00')])
    await page.goto(`/agenda?semana=${SEMANA}`)
    const quinta = page.getByRole('region', { name: 'Quinta, 11' })
    await quinta.dispatchEvent('dragover')
    await expect(quinta).toHaveClass(/dia-sobre/)
    await page.getByRole('button', { name: /Reunião/ }).dragTo(quinta, { targetPosition: { x: 40, y: 40 } })
    await expect(page.getByRole('status').filter({ hasText: 'Reunião agora é quinta' })).toBeVisible()
  })
})

test.describe('celular não arrasta', () => {
  test.use({ viewport: { width: 390, height: 800 } })

  test('C7: lista por dia com Dia livre, hora, Tipo e local, e a janela abre ao tocar', async ({ page }) => {
    await servidor(page, [{ ...comp('a', 'Reunião da equipe', '2027-03-09', '10:00', '11:00'), local: 'Escritório' } as Comp])
    await page.goto(`/agenda?semana=${SEMANA}`)
    await expect(page.getByRole('region')).toHaveCount(5)
    await expect(page.getByRole('region', { name: 'Segunda, 8' })).toContainText('Dia livre')
    const terca = page.getByRole('region', { name: 'Terça, 9' })
    await expect(terca).not.toContainText('Dia livre')
    await expect(terca.getByRole('button')).toHaveText('10:00Reunião da equipeReunião, Escritório')
    await terca.getByRole('button').click()
    await expect(page.getByRole('dialog', { name: 'Reunião da equipe' })).toBeVisible()
  })

  test('cartões não são arrastáveis', async ({ page }) => {
    await servidor(page, [comp('a', 'Reunião', '2027-03-09')])
    await page.goto(`/agenda?semana=${SEMANA}`)
    await expect(page.getByRole('button', { name: /Reunião/ })).toHaveAttribute('draggable', 'false')
  })
})

test.describe('respostas fora de ordem', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('resposta atrasada da semana anterior não sobrescreve a atual', async ({ page }) => {
    await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: TITULAR }))
    await page.route('**/api/agenda?*', async (route) => {
      const de = new URL(route.request().url()).searchParams.get('de')
      if (de === SEMANA) {
        await new Promise((r) => setTimeout(r, 1000))
        return route.fulfill({ status: 200, json: { compromissos: [], prazos: [] } })
      }
      return route.fulfill({ status: 200, json: { compromissos: [comp('b', 'Da próxima', '2027-03-16')], prazos: [] } })
    })
    await page.goto(`/agenda?semana=${SEMANA}`)
    await page.getByRole('button', { name: 'Próxima' }).click()
    await expect(page.getByText('Da próxima')).toBeVisible()
    await page.waitForTimeout(1500)
    await expect(page.getByText('Da próxima')).toBeVisible()
    await expect(page.getByText('Nada marcado')).toHaveCount(0)
  })
})
