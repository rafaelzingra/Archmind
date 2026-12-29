import { expect, test, type Page } from '@playwright/test'

const TITULAR = {
  id: '1',
  nome: 'Ana',
  email: 'ana@studio.com',
  papel: 'TITULAR',
  escritorio: 'Studio Teste',
}
// Quarta-feira; a semana vai de segunda 11 a domingo 17 de janeiro de 2027
const AGORA = new Date(2027, 0, 13, 10, 0, 0)

type T = {
  id: string
  titulo: string
  dia: string | null
  concluida: boolean
  projeto: { id: string; nome: string } | null
}

const JATOBA = { id: 'p1', nome: 'Casa Jatobá' }

function tarefa(id: string, titulo: string, dia: string | null, extra: Partial<T> = {}): T {
  return { id, titulo, dia, concluida: false, projeto: null, ...extra }
}

async function preparar(page: Page, inicial: T[]) {
  const estado = {
    tarefas: inicial.map((t) => ({ ...t })),
    proximo: 100,
    corposPost: [] as unknown[],
    corposPatch: [] as Record<string, unknown>[],
    falha: null as { metodo: string; status: number } | null,
  }
  await page.clock.setFixedTime(AGORA)
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: TITULAR }))
  await page.route('**/api/projetos', (route) => route.fulfill({ status: 200, json: [JATOBA] }))
  await page.route('**/api/tarefas', async (route) => {
    const req = route.request()
    if (req.method() === 'GET') {
      // o servidor devolve por dia, sem dia por último
      const ordenadas = [...estado.tarefas].sort((x, y) => (x.dia ?? '9999').localeCompare(y.dia ?? '9999'))
      return route.fulfill({ status: 200, json: ordenadas })
    }
    const corpo = req.postDataJSON()
    estado.corposPost.push(corpo)
    if (!String(corpo.titulo).trim()) {
      return route.fulfill({
        status: 400,
        json: {
          erro: 'invalido',
          campos: { titulo: 'Informe o título da tarefa (até 200 caracteres)' },
        },
      })
    }
    const nova = tarefa(`n${estado.proximo++}`, String(corpo.titulo).trim(), corpo.dia ?? null, {
      projeto: corpo.projetoId ? JATOBA : null,
    })
    estado.tarefas.push(nova)
    return route.fulfill({ status: 201, json: nova })
  })
  await page.route('**/api/tarefas/*', async (route) => {
    const req = route.request()
    const id = req.url().split('/').pop()!
    if (estado.falha && estado.falha.metodo === req.method())
      return route.fulfill({
        status: estado.falha.status,
        json: { erro: 'x' },
      })
    const t = estado.tarefas.find((x) => x.id === id)
    if (!t)
      return route.fulfill({
        status: 404,
        json: { erro: 'tarefa_nao_encontrada' },
      })
    if (req.method() === 'DELETE') {
      estado.tarefas = estado.tarefas.filter((x) => x.id !== id)
      return route.fulfill({ status: 204 })
    }
    const corpo = req.postDataJSON()
    estado.corposPatch.push(corpo)
    if ('titulo' in corpo) {
      const novo = String(corpo.titulo).trim()
      if (!novo || novo.length > 200) {
        return route.fulfill({
          status: 400,
          json: {
            erro: 'invalido',
            campos: {
              titulo: 'Informe o título da tarefa (até 200 caracteres)',
            },
          },
        })
      }
      t.titulo = novo
    }
    if ('dia' in corpo) t.dia = corpo.dia
    if ('concluida' in corpo) t.concluida = corpo.concluida
    return route.fulfill({ status: 200, json: t })
  })
  return estado
}

const EXEMPLO = [
  tarefa('a', 'Mandar fotos', '2027-01-08'),
  tarefa('b', 'Escolher piso do banho', '2027-01-13', { projeto: JATOBA }),
  tarefa('c', 'Montar painel', '2027-01-15'),
  tarefa('d', 'Visitar obra', '2027-01-20'),
  tarefa('e', 'Atualizar portfólio', null),
  tarefa('f', 'Enviar ata', '2027-01-05', { concluida: true }),
]

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 800 }],
  ['celular', { width: 390, height: 800 }],
] as const) {
  test.describe(`tarefas no ${nome}`, () => {
    test.use({ viewport })

    test('vazio mostra a mensagem e o campo de adicionar', async ({ page }) => {
      await preparar(page, [])
      await page.goto('/tarefas')
      await expect(page.getByRole('heading', { name: '0 tarefas abertas' })).toBeVisible()
      await expect(page.getByText('Nenhuma tarefa ainda')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Adicionar' })).toBeVisible()
    })

    test('lista agrupa pelo relógio do navegador, sem rolagem horizontal', async ({ page }) => {
      await preparar(page, EXEMPLO)
      await page.goto('/tarefas')
      await expect(page.getByRole('heading', { name: '5 tarefas abertas' })).toBeVisible()
      await expect(page.getByRole('textbox', { name: 'Escreva uma tarefa para hoje' })).toBeVisible()
      const grupos = await page.locator('section.grupo h2').allTextContents()
      expect(grupos).toEqual(['Hoje', 'Resto da semana', 'Sem dia', 'Mais adiante'])
      // atrasada em Hoje, com o dia em destaque; concluída riscada no grupo do dia, fora da contagem
      const hoje = page.getByRole('region', { name: 'Hoje' })
      await expect(hoje).toContainText('Mandar fotos')
      await expect(hoje.locator('.vencido')).toHaveText('Sex, 8 de janeiro')
      await expect(hoje).toContainText('Casa Jatobá')
      await expect(hoje).toContainText('Enviar ata')
      await expect(hoje.locator('.riscado')).toHaveText('Enviar ata')
      await expect(hoje.getByLabel('Concluir Enviar ata')).toBeChecked()
      await expect(page.getByRole('region', { name: 'Resto da semana' })).toContainText('Montar painel')
      await expect(page.getByRole('region', { name: 'Mais adiante' })).toContainText('Visitar obra')
      await expect(page.getByRole('region', { name: 'Sem dia' })).toContainText('Escritório')
      // sem Excluir, sem selo Atrasada, e só a atrasada mostra o dia
      await expect(page.getByRole('button', { name: /Excluir/ })).toHaveCount(0)
      await expect(page.getByText('Atrasada', { exact: true })).toHaveCount(0)
      await expect(page.locator('.vencido')).toHaveCount(1)
      const largura = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
      expect(largura[0]).toBeLessThanOrEqual(largura[1])
    })

    test('adiciona pelo campo para hoje', async ({ page }) => {
      const estado = await preparar(page, [])
      await page.goto('/tarefas')
      await page.getByLabel('Escreva uma tarefa para hoje').fill('  Ligar para o marceneiro ')
      await page.getByRole('button', { name: 'Adicionar' }).click()
      await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('Ligar para o marceneiro')
      await expect(page.getByRole('heading', { name: '1 tarefa aberta' })).toBeVisible()
      expect(estado.corposPost[0]).toMatchObject({ dia: '2027-01-13' })
    })

    test('título vazio mostra o erro ao lado do campo', async ({ page }) => {
      const estado = await preparar(page, [])
      await page.goto('/tarefas')
      await page.getByLabel('Escreva uma tarefa para hoje').fill('   ')
      await page.getByRole('button', { name: 'Adicionar' }).click()
      await expect(page.getByText('Informe o título da tarefa')).toBeVisible()
      expect(estado.tarefas).toHaveLength(0)
    })

    test('formulário Novo cria com projeto e sem dia', async ({ page }) => {
      const estado = await preparar(page, [])
      await page.goto('/tarefas')
      await page.getByRole('button', { name: 'Novo', exact: true }).click()
      const janela = page.getByRole('dialog', { name: 'Novo' })
      await expect(janela.getByLabel('O que é')).toHaveValue('TAREFA')
      await expect(janela.getByLabel('Dia')).toHaveValue('2027-01-13')
      await janela.getByLabel('O que precisa ser feito').fill('Pedir orçamento')
      await janela.getByLabel('Dia').fill('')
      await janela.getByLabel('Projeto').selectOption('p1')
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByRole('region', { name: 'Sem dia' })).toContainText('Pedir orçamento')
      await expect(page.getByRole('region', { name: 'Sem dia' })).toContainText('Casa Jatobá')
      expect(estado.corposPost[0]).toMatchObject({
        projetoId: 'p1',
        dia: null,
      })
    })

    test('formulário Novo mostra erro de título e a tela não tem outro botão Novo', async ({ page }) => {
      const estado = await preparar(page, [])
      await page.goto('/tarefas')
      await expect(page.getByRole('button', { name: 'Novo', exact: true })).toHaveCount(1)
      await page.getByRole('button', { name: 'Novo', exact: true }).click()
      await page.getByRole('dialog', { name: 'Novo' }).getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByRole('dialog', { name: 'Novo' }).getByText('Informe o título da tarefa')).toBeVisible()
      expect(estado.corposPost).toHaveLength(0)
    })

    test('conclui e reabre', async ({ page }) => {
      await preparar(page, [tarefa('b', 'Escolher piso', '2027-01-13')])
      await page.goto('/tarefas')
      await page.getByLabel('Concluir Escolher piso').click()
      await expect(page.getByRole('heading', { name: '0 tarefas abertas' })).toBeVisible()
      await expect(page.getByRole('region', { name: 'Hoje' }).locator('.riscado')).toHaveText('Escolher piso')
      await page.getByLabel('Concluir Escolher piso').click()
      await expect(page.getByRole('heading', { name: '1 tarefa aberta' })).toBeVisible()
      await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('Escolher piso')
    })

    test('exclui pela janela depois de confirmar e o foco vai ao campo', async ({ page }) => {
      await preparar(page, [tarefa('b', 'Escolher piso', '2027-01-13')])
      await page.goto('/tarefas')
      await page.getByRole('button', { name: 'Escolher piso' }).click()
      const janela = page.getByRole('dialog', { name: 'Tarefa' })
      await janela.getByRole('button', { name: 'Excluir tarefa' }).click()
      await expect(janela.getByText('Excluir a tarefa "Escolher piso"?')).toBeVisible()
      await janela.getByRole('button', { name: 'Cancelar' }).click()
      await expect(janela.getByLabel('Título')).toBeVisible()
      await janela.getByRole('button', { name: 'Excluir tarefa' }).click()
      await janela.getByRole('button', { name: 'Excluir', exact: true }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(page.getByText('Nenhuma tarefa ainda')).toBeVisible()
      await expect(page.getByLabel('Escreva uma tarefa para hoje')).toBeFocused()
    })

    test('janela edita título e dia, mostra Salvo e reordena', async ({ page }) => {
      const estado = await preparar(page, EXEMPLO)
      await page.goto('/tarefas')
      await page.getByRole('button', { name: 'Montar painel' }).click()
      const janela = page.getByRole('dialog', { name: 'Tarefa' })
      await expect(janela.getByLabel('Título')).toBeFocused()
      await expect(janela.getByText('Projeto: Escritório')).toBeVisible()
      await janela.getByLabel('Título').fill('Montar painel novo')
      await janela.getByLabel('Dia').selectOption('2027-01-13')
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(page.getByRole('status').filter({ hasText: 'Salvo' })).toBeVisible()
      await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('Montar painel novo')
      await expect(page.getByRole('region', { name: 'Resto da semana' })).toHaveCount(0)
      expect(estado.corposPatch[0]).toEqual({
        titulo: 'Montar painel novo',
        dia: '2027-01-13',
      })
      // salvou com outro dia: o botão sumiu e o foco vai ao campo
      await expect(page.getByLabel('Escreva uma tarefa para hoje')).toBeFocused()
    })

    test('janela salva só o título e o foco volta ao título da tarefa', async ({ page }) => {
      await preparar(page, [tarefa('b', 'Escolher piso', '2027-01-13')])
      await page.goto('/tarefas')
      await page.getByRole('button', { name: 'Escolher piso' }).click()
      await page.getByLabel('Título').fill('Escolher piso do banho')
      await page.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByRole('button', { name: 'Escolher piso do banho' })).toBeFocused()
    })

    test('janela fecha por Esc, clique fora e Fechar, com o foco no título', async ({ page }) => {
      await preparar(page, [tarefa('b', 'Escolher piso', '2027-01-13')])
      await page.goto('/tarefas')
      const abrir = page.getByRole('button', { name: 'Escolher piso' })
      await abrir.click()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(abrir).toBeFocused()
      await abrir.click()
      await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await abrir.click()
      await page.mouse.click(2, 2)
      await expect(page.getByRole('dialog')).toHaveCount(0)
    })

    test('janela oferece hoje e a semana corrente; atrasada de semana passada vai para hoje', async ({ page }) => {
      const estado = await preparar(page, [tarefa('a', 'Mandar fotos', '2026-12-30')])
      await page.goto('/tarefas')
      await page.getByRole('button', { name: 'Mandar fotos' }).click()
      const janela = page.getByRole('dialog', { name: 'Tarefa' })
      const opcoes = await janela.getByLabel('Dia').locator('option').allTextContents()
      expect(opcoes).toContain('Sem dia')
      expect(opcoes).toContain('Hoje, Qua, 13 de janeiro')
      expect(opcoes).toContain('Seg, 11 de janeiro')
      expect(opcoes).toContain('Qua, 30 de dezembro')
      expect(new Set(opcoes).size).toBe(opcoes.length)
      await janela.getByLabel('Dia').selectOption('2027-01-13')
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByRole('region', { name: 'Hoje' }).locator('.vencido')).toHaveCount(0)
      expect(estado.corposPatch[0]).toMatchObject({ dia: '2027-01-13' })
    })

    test('janela: título vazio e longo mostram erro no campo e não fecham', async ({ page }) => {
      await preparar(page, [tarefa('b', 'Escolher piso', '2027-01-13')])
      await page.goto('/tarefas')
      await page.getByRole('button', { name: 'Escolher piso' }).click()
      const janela = page.getByRole('dialog', { name: 'Tarefa' })
      await janela.getByLabel('Título').fill('   ')
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(janela.getByText('Informe o título da tarefa')).toBeVisible()
      await janela.getByLabel('Título').fill('a'.repeat(201))
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(janela.getByText('Informe o título da tarefa')).toBeVisible()
    })

    test('janela: 404 ao salvar fecha, avisa e recarrega; 500 mantém a janela com o erro', async ({ page }) => {
      const estado = await preparar(page, [tarefa('b', 'Escolher piso', '2027-01-13'), tarefa('c', 'Outra', '2027-01-13')])
      await page.goto('/tarefas')
      await page.getByRole('button', { name: 'Escolher piso' }).click()
      estado.falha = { metodo: 'PATCH', status: 500 }
      await page.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByRole('dialog').getByText('Algo deu errado. Tente de novo')).toBeVisible()
      estado.falha = null
      estado.tarefas = estado.tarefas.filter((t) => t.id !== 'b')
      await page.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(page.getByText('Tarefa não encontrada')).toBeVisible()
      await expect(page.getByText('Escolher piso')).toHaveCount(0)
      await expect(page.getByText('Outra')).toBeVisible()
    })

    test('janela: 404 e 500 ao excluir', async ({ page }) => {
      const estado = await preparar(page, [tarefa('b', 'Escolher piso', '2027-01-13'), tarefa('c', 'Outra', '2027-01-13')])
      await page.goto('/tarefas')
      await page.getByRole('button', { name: 'Escolher piso' }).click()
      await page.getByRole('button', { name: 'Excluir tarefa' }).click()
      estado.falha = { metodo: 'DELETE', status: 500 }
      await page.getByRole('button', { name: 'Excluir', exact: true }).click()
      await expect(page.getByRole('dialog').getByText('Algo deu errado. Tente de novo')).toBeVisible()
      estado.falha = null
      estado.tarefas = estado.tarefas.filter((t) => t.id !== 'b')
      await page.getByRole('button', { name: 'Excluir', exact: true }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(page.getByText('Tarefa não encontrada')).toBeVisible()
      await expect(page.getByText('Outra')).toBeVisible()
    })

    test('concluir com erro geral mostra a mensagem', async ({ page }) => {
      const estado = await preparar(page, [tarefa('b', 'Escolher piso', '2027-01-13')])
      await page.goto('/tarefas')
      estado.falha = { metodo: 'PATCH', status: 500 }
      await page.getByLabel('Concluir Escolher piso').click()
      await expect(page.getByText('Algo deu errado. Tente de novo')).toBeVisible()
    })

    test('concluir tarefa já excluída mostra "Tarefa não encontrada" e atualiza a lista', async ({ page }) => {
      const estado = await preparar(page, [tarefa('b', 'Escolher piso', '2027-01-13'), tarefa('c', 'Outra', '2027-01-13')])
      await page.goto('/tarefas')
      await expect(page.getByText('Escolher piso')).toBeVisible()
      estado.tarefas = estado.tarefas.filter((t) => t.id !== 'b')
      await page.getByLabel('Concluir Escolher piso').click()
      await expect(page.getByText('Tarefa não encontrada')).toBeVisible()
      await expect(page.getByText('Escolher piso')).toHaveCount(0)
      await expect(page.getByText('Outra')).toBeVisible()
    })

    test('falha do servidor ao carregar', async ({ page }) => {
      await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: TITULAR }))
      await page.route('**/api/tarefas', (route) => route.fulfill({ status: 500, json: { erro: 'x' } }))
      await page.goto('/tarefas')
      await expect(page.getByText('Algo deu errado. Tente de novo')).toBeVisible()
    })
  })
}

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 800 }],
  ['celular', { width: 390, height: 800 }],
] as const) {
  test.describe(`planner no ${nome}`, () => {
    test.use({ viewport })

    test('mostra cinco dias úteis e Sem dia numa linha, hoje destacado, sem Excluir nem Atrasada', async ({ page }) => {
      await preparar(page, EXEMPLO)
      await page.goto('/tarefas?visao=planner')
      await expect(page.locator('.coluna h2')).toHaveCount(6)
      const titulos = await page.locator('.coluna h2').allTextContents()
      expect(titulos).toEqual(['Segunda, 11', 'Terça, 12', 'Quarta, 13', 'Quinta, 14', 'Sexta, 15', 'Sem dia'])
      await expect(page.locator('.coluna-hoje h2')).toHaveText('Quarta, 13')
      await expect(page.getByRole('region', { name: 'Quarta, 13' })).toContainText('Escolher piso do banho')
      await expect(page.getByRole('region', { name: 'Sexta, 15' })).toContainText('Montar painel')
      await expect(page.getByRole('region', { name: 'Sem dia' })).toContainText('Atualizar portfólio')
      await expect(page.getByRole('region', { name: 'Terça, 12' })).toContainText('Nenhuma tarefa')
      await expect(page.getByRole('button', { name: /Excluir/ })).toHaveCount(0)
      await expect(page.getByText('Atrasada', { exact: true })).toHaveCount(0)
      // tarefa de outra semana não tem coluna; a de fim de semana também não (R3)
      await expect(page.getByText('Visitar obra')).toHaveCount(0)
      await expect(page.getByText('Mandar fotos')).toHaveCount(0)
      const opcoes = await page.getByLabel('Dia de Montar painel').locator('option').allTextContents()
      expect(opcoes).toEqual(['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sem dia'])
      const topo = await page.locator('.coluna').evaluateAll((cs) => cs.map((c) => Math.round(c.getBoundingClientRect().top)))
      if (page.viewportSize()!.width > 700) expect(new Set(topo).size).toBe(1)
      const largura = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
      expect(largura[0]).toBeLessThanOrEqual(largura[1])
    })

    test('tarefa de fim de semana fica fora das colunas e continua na lista', async ({ page }) => {
      await preparar(page, [tarefa('s', 'Passear na obra', '2027-01-16')])
      await page.goto('/tarefas?visao=planner')
      await expect(page.getByText('Passear na obra')).toHaveCount(0)
      await page.getByRole('button', { name: 'Lista' }).click()
      await expect(page.getByRole('region', { name: 'Resto da semana' })).toContainText('Passear na obra')
    })

    test('planner: título abre a janela; 404 e 500 ao escolher o dia', async ({ page }) => {
      const estado = await preparar(page, [tarefa('b', 'Escolher piso', '2027-01-13'), tarefa('c', 'Outra', '2027-01-14')])
      await page.goto('/tarefas?visao=planner')
      await page.getByRole('button', { name: 'Escolher piso' }).click()
      await expect(page.getByRole('dialog', { name: 'Tarefa' })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('button', { name: 'Escolher piso' })).toBeFocused()
      estado.falha = { metodo: 'PATCH', status: 500 }
      await page.getByLabel('Dia de Outra').selectOption('2027-01-15')
      await expect(page.getByText('Algo deu errado. Tente de novo')).toBeVisible()
      estado.falha = null
      estado.tarefas = estado.tarefas.filter((t) => t.id !== 'c')
      await page.getByLabel('Dia de Outra').selectOption('2027-01-15')
      await expect(page.getByText('Tarefa não encontrada')).toBeVisible()
      await expect(page.getByText('Outra')).toHaveCount(0)
    })

    test('planner: salvar com outro dia leva o foco ao título da página', async ({ page }) => {
      await preparar(page, [tarefa('b', 'Escolher piso', '2027-01-13')])
      await page.goto('/tarefas?visao=planner')
      await page.getByRole('button', { name: 'Escolher piso' }).click()
      await page.getByRole('dialog').getByLabel('Dia').selectOption('2027-01-14')
      await page.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByRole('region', { name: 'Quinta, 14' })).toContainText('Escolher piso')
      await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
    })

    test('muda de dia pelo seletor e a lista reflete', async ({ page }) => {
      await preparar(page, EXEMPLO)
      await page.goto('/tarefas?visao=planner')
      await page.getByLabel('Dia de Montar painel').selectOption('2027-01-11')
      await expect(page.getByRole('region', { name: 'Segunda, 11' })).toContainText('Montar painel')
      await page.getByLabel('Dia de Montar painel').selectOption('')
      await expect(page.getByRole('region', { name: 'Sem dia' })).toContainText('Montar painel')
      await page.getByRole('button', { name: 'Lista' }).click()
      await expect(page.getByRole('region', { name: 'Sem dia' })).toContainText('Montar painel')
      await expect(page.getByRole('region', { name: 'Resto da semana' })).toHaveCount(0)
    })

    test('navega entre semanas; Sem dia fica e Hoje volta', async ({ page }) => {
      await preparar(page, EXEMPLO)
      await page.goto('/tarefas?visao=planner')
      await page.getByRole('button', { name: 'Semana anterior' }).click()
      await expect(page.getByRole('region', { name: 'Sexta, 8' })).toContainText('Mandar fotos')
      await page.getByRole('button', { name: 'Hoje', exact: true }).click()
      await page.getByRole('button', { name: 'Próxima semana' }).click()
      await expect(page).toHaveURL(/semana=2027-01-18/)
      await expect(page.getByRole('region', { name: 'Quarta, 20' })).toContainText('Visitar obra')
      await expect(page.getByRole('region', { name: 'Sem dia' })).toContainText('Atualizar portfólio')
      await expect(page.locator('.coluna-hoje')).toHaveCount(0)
      await page.getByRole('button', { name: 'Hoje', exact: true }).click()
      await expect(page.locator('.coluna-hoje h2')).toHaveText('Quarta, 13')
    })
  })
}

test.describe('tarefas: criação com dia, ordem e planner', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('Novo com dia anterior vai para Hoje com o dia em destaque e envia o dia', async ({ page }) => {
    const estado = await preparar(page, [])
    await page.goto('/tarefas')
    await page.getByRole('button', { name: 'Novo', exact: true }).click()
    const janela = page.getByRole('dialog', { name: 'Novo' })
    await janela.getByLabel('O que precisa ser feito').fill('Devolver chaves')
    await janela.getByLabel('Dia').fill('2027-01-05')
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('Devolver chaves')
    await expect(page.getByRole('region', { name: 'Hoje' }).locator('.vencido')).toHaveText('Ter, 5 de janeiro')
    expect(estado.corposPost[0]).toMatchObject({
      dia: '2027-01-05',
      projetoId: null,
    })
  })

  test('tarefa criada com dia anterior entra na ordem do servidor', async ({ page }) => {
    await preparar(page, [tarefa('x', 'Depois', '2027-01-15'), tarefa('y', 'Sem dia', null)])
    await page.goto('/tarefas')
    await page.getByRole('button', { name: 'Novo', exact: true }).click()
    const janela = page.getByRole('dialog', { name: 'Novo' })
    await janela.getByLabel('O que precisa ser feito').fill('Antes')
    await janela.getByLabel('Dia').fill('2027-01-14')
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(page.getByRole('region', { name: 'Resto da semana' }).getByRole('listitem')).toHaveCount(2)
    await expect(page.getByRole('region', { name: 'Resto da semana' }).locator('.tarefa-titulo')).toHaveText(['Antes', 'Depois'])
    // mover também reordena: "Depois" passa para antes de "Antes"
    await page.getByRole('button', { name: 'Planner da semana' }).click()
    await page.getByLabel('Dia de Depois').selectOption('2027-01-13')
    await page.getByRole('button', { name: 'Lista' }).click()
    await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('Depois')
  })

  test('conclui e reabre pelo planner', async ({ page }) => {
    await preparar(page, [tarefa('b', 'Escolher piso', '2027-01-13')])
    await page.goto('/tarefas?visao=planner')
    await page.getByLabel('Concluir Escolher piso').click()
    await expect(page.getByRole('heading', { name: '0 tarefas abertas' })).toBeVisible()
    await expect(page.locator('.cartao-tarefa .riscado')).toHaveText('Escolher piso')
    await page.getByLabel('Concluir Escolher piso').click()
    await expect(page.getByRole('heading', { name: '1 tarefa aberta' })).toBeVisible()
    await expect(page.locator('.riscado')).toHaveCount(0)
  })

  test('Adicionar fica desabilitado durante o envio', async ({ page }) => {
    await preparar(page, [])
    let liberar: () => void = () => {}
    const segura = new Promise<void>((r) => (liberar = r))
    await page.route('**/api/tarefas', async (route) => {
      if (route.request().method() === 'POST') {
        await segura
        return route.fulfill({
          status: 201,
          json: tarefa('z', 'Uma', '2027-01-13'),
        })
      }
      return route.fallback()
    })
    await page.goto('/tarefas')
    await page.getByLabel('Escreva uma tarefa para hoje').fill('Uma')
    await page.getByRole('button', { name: 'Adicionar' }).click()
    await expect(page.getByRole('button', { name: 'Adicionar' })).toBeDisabled()
    liberar()
    await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('Uma')
    await expect(page.getByRole('button', { name: 'Adicionar' })).toBeEnabled()
  })
})

test.describe('tarefas no celular: coluna única (C7)', () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true })

  test('planner vira uma coluna por dia na mesma ordem e a janela abre ao tocar', async ({ page }) => {
    await preparar(page, EXEMPLO)
    await page.goto('/tarefas?visao=planner')
    await expect(page.locator('.coluna')).toHaveCount(6)
    const caixas = await page.locator('.coluna').evaluateAll((cs) =>
      cs.map((c) => {
        const r = c.getBoundingClientRect()
        return { esq: Math.round(r.left), topo: Math.round(r.top) }
      }),
    )
    expect(caixas).toHaveLength(6)
    expect(new Set(caixas.map((c) => c.esq)).size).toBe(1)
    expect(caixas.map((c) => c.topo)).toEqual([...caixas.map((c) => c.topo)].sort((a, b) => a - b))
    expect(new Set(caixas.map((c) => c.topo)).size).toBe(6)
    await page.getByRole('button', { name: 'Montar painel' }).tap()
    await expect(page.getByRole('dialog', { name: 'Tarefa' })).toBeVisible()
    await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).tap()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('lista no celular abre a janela ao tocar no título', async ({ page }) => {
    await preparar(page, EXEMPLO)
    await page.goto('/tarefas')
    await page.getByRole('button', { name: 'Montar painel' }).tap()
    await expect(page.getByRole('dialog', { name: 'Tarefa' }).getByLabel('Título')).toHaveValue('Montar painel')
  })
})
