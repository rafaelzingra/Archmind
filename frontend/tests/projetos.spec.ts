import { expect, test, type Page } from '@playwright/test'
import { numeroBR } from '../src/numero'

const TITULAR = { id: '1', nome: 'Ana', email: 'ana@studio.com', papel: 'TITULAR', escritorio: 'Studio Teste' }

const MARIA = { id: 'c1', nome: 'Maria Souza', email: 'maria@x.com', telefone: '11 99999-0000' }

function projeto(id: string, nome: string, prazo: string, etapa = 'BRIEFING', cliente = MARIA) {
  return { id, nome, prazo, areaM2: 120.5, etapa, cliente }
}

async function comSessao(page: Page) {
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: TITULAR }))
}

async function comLista(page: Page, projetos: unknown[], clientes: unknown[] = []) {
  await page.route('**/api/projetos', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ status: 200, json: projetos })
    return route.fallback()
  })
  await page.route('**/api/clientes', (route) => route.fulfill({ status: 200, json: clientes }))
}

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 800 }],
  ['celular', { width: 390, height: 800 }],
] as const) {
  test.describe(`lista de projetos no ${nome}`, () => {
    test.use({ viewport })

    test('vazio mostra a mensagem e o botão', async ({ page }) => {
      await comSessao(page)
      await comLista(page, [])
      await page.goto('/projetos')
      await expect(page.getByText('Nenhum projeto ainda')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Novo projeto' })).toBeVisible()
    })

    test('lista com itens, prazo vencido e sem rolagem horizontal', async ({ page }) => {
      await comSessao(page)
      await comLista(page, [
        projeto('p1', 'Casa Alfa', '2020-01-15'),
        projeto('p2', 'Obra Beta', '2020-02-01', 'OBRA'),
        projeto('p3', 'Loja Gama', '2099-05-20', 'ANTEPROJETO'),
      ])
      await page.goto('/projetos')
      const itens = page.getByRole('listitem').filter({ hasText: 'Prazo' })
      await expect(itens).toHaveCount(3)
      await expect(itens.nth(0)).toContainText('Casa Alfa')
      await expect(itens.nth(0)).toContainText('Maria Souza')
      await expect(itens.nth(0)).toContainText('Briefing')
      await expect(itens.nth(0)).toContainText('15 jan 2020 (vencido)')
      await expect(itens.nth(0)).toContainText('120,5 m²')
      await expect(itens.nth(1)).not.toContainText('vencido')
      await expect(itens.nth(2)).toContainText('Anteprojeto')
      await expect(itens.nth(2)).not.toContainText('vencido')
      const largura = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
      expect(largura[0]).toBeLessThanOrEqual(largura[1])
    })

    test('falha do servidor mostra a mensagem geral', async ({ page }) => {
      await comSessao(page)
      await page.route('**/api/projetos', (route) => route.fulfill({ status: 500, json: {} }))
      await page.route('**/api/clientes', (route) => route.fulfill({ status: 500, json: {} }))
      await page.goto('/projetos')
      await expect(page.getByRole('alert')).toHaveText('Algo deu errado. Tente de novo')
    })
  })
}

test.describe('novo projeto', () => {
  test.use({ viewport: { width: 390, height: 800 } })

  test('com cliente novo faz uma chamada só e abre a página', async ({ page }) => {
    await comSessao(page)
    await comLista(page, [])
    let corpo: Record<string, unknown> | null = null
    await page.route('**/api/projetos', (route) => {
      if (route.request().method() === 'POST') {
        corpo = route.request().postDataJSON()
        return route.fulfill({ status: 201, json: projeto('p9', 'Casa Nova', '2027-03-10') })
      }
      return route.fulfill({ status: 200, json: [] })
    })
    await page.route('**/api/projetos/p9', (route) =>
      route.fulfill({ status: 200, json: projeto('p9', 'Casa Nova', '2027-03-10') }),
    )
    await page.goto('/projetos')
    await page.getByRole('button', { name: 'Novo projeto' }).click()
    await page.getByLabel('Nome do projeto').fill('Casa Nova')
    await page.getByLabel('Prazo').fill('2027-03-10')
    await page.getByLabel('Área (m²)').fill('120,5')
    await expect(page.getByLabel('Nome do cliente')).toBeVisible()
    await page.getByLabel('Nome do cliente').fill('Maria Souza')
    await page.getByLabel('E-mail (opcional)').fill('maria@x.com')
    await page.getByRole('button', { name: 'Criar projeto' }).click()
    await expect(page).toHaveURL(/\/projetos\/p9$/)
    expect(corpo).toEqual({
      nome: 'Casa Nova',
      prazo: '2027-03-10',
      areaM2: 120.5,
      cliente: { nome: 'Maria Souza', email: 'maria@x.com', telefone: '' },
    })
  })

  test('com cliente existente envia só o id', async ({ page }) => {
    await comSessao(page)
    await comLista(page, [], [MARIA])
    let corpo: Record<string, unknown> | null = null
    await page.route('**/api/projetos', (route) => {
      if (route.request().method() === 'POST') {
        corpo = route.request().postDataJSON()
        return route.fulfill({ status: 201, json: projeto('p9', 'Casa', '2027-03-10') })
      }
      return route.fulfill({ status: 200, json: [] })
    })
    await page.route('**/api/projetos/p9', (route) =>
      route.fulfill({ status: 200, json: projeto('p9', 'Casa', '2027-03-10') }),
    )
    await page.goto('/projetos')
    await page.getByRole('button', { name: 'Novo projeto' }).click()
    await page.getByLabel('Nome do projeto').fill('Casa')
    await page.getByLabel('Prazo').fill('2027-03-10')
    await page.getByLabel('Área (m²)').fill('80')
    await page.getByLabel('Cliente', { exact: true }).selectOption('c1')
    await expect(page.getByLabel('Nome do cliente')).toHaveCount(0)
    await page.getByRole('button', { name: 'Criar projeto' }).click()
    await expect(page).toHaveURL(/\/projetos\/p9$/)
    expect(corpo).toEqual({ nome: 'Casa', prazo: '2027-03-10', areaM2: 80, clienteId: 'c1' })
  })

  test('erros de campo aparecem ao lado do campo', async ({ page }) => {
    await comSessao(page)
    await page.route('**/api/projetos', (route) => {
      if (route.request().method() === 'POST')
        return route.fulfill({
          status: 400,
          json: {
            erro: 'invalido',
            campos: {
              nome: 'Informe o nome do projeto (até 120 caracteres)',
              areaM2: 'Informe uma área maior que zero, com até 2 casas decimais',
              cliente: 'Escolha um cliente ou informe um novo',
            },
          },
        })
      return route.fulfill({ status: 200, json: [] })
    })
    await page.route('**/api/clientes', (route) => route.fulfill({ status: 200, json: [MARIA] }))
    await page.goto('/projetos')
    await page.getByRole('button', { name: 'Novo projeto' }).click()
    await page.getByRole('button', { name: 'Criar projeto' }).click()
    await expect(page.getByText('Informe o nome do projeto')).toBeVisible()
    await expect(page.getByText('Informe uma área maior que zero')).toBeVisible()
    await expect(page.getByText('Escolha um cliente ou informe um novo')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Novo projeto' })).toBeVisible()
  })
})

const ETAPAS = ['BRIEFING', 'ESTUDO_PRELIMINAR', 'ANTEPROJETO', 'EXECUTIVO', 'OBRA']

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 800 }],
  ['celular', { width: 390, height: 800 }],
] as const) {
  test.describe(`página do projeto no ${nome}`, () => {
    test.use({ viewport })

    test('mostra etapa, prazo, área e cliente, e avança até Obra sem botão', async ({ page }) => {
      await comSessao(page)
      let etapa = 'BRIEFING'
      await page.route('**/api/projetos/p1', (route) =>
        route.fulfill({ status: 200, json: projeto('p1', 'Casa Alfa', '2027-03-10', etapa) }),
      )
      await page.route('**/api/projetos/p1/avancar', (route) => {
        expect(route.request().postDataJSON()).toEqual({ etapaAtual: etapa })
        etapa = ETAPAS[ETAPAS.indexOf(etapa) + 1]
        return route.fulfill({ status: 200, json: projeto('p1', 'Casa Alfa', '2027-03-10', etapa) })
      })
      await page.goto('/projetos/p1')
      await expect(page.getByRole('heading', { name: 'Casa Alfa' })).toBeVisible()
      await expect(page.getByText('10 mar 2027')).toBeVisible()
      await expect(page.getByText('120,5 m²')).toBeVisible()
      await expect(page.getByText('Maria Souza')).toBeVisible()
      await expect(page.getByText('maria@x.com')).toBeVisible()
      await expect(page.getByText('11 99999-0000')).toBeVisible()
      for (const rotulo of ['Estudo preliminar', 'Anteprojeto', 'Executivo', 'Obra']) {
        await page.getByRole('button', { name: `Avançar para ${rotulo}` }).click()
        await expect(page.getByText('Etapa atual').locator('xpath=following-sibling::dd[1]')).toHaveText(rotulo)
      }
      await expect(page.getByRole('button', { name: /Avançar/ })).toHaveCount(0)
    })

    test('etapa desatualizada recarrega e avisa', async ({ page }) => {
      await comSessao(page)
      let etapa = 'BRIEFING'
      await page.route('**/api/projetos/p1', (route) =>
        route.fulfill({ status: 200, json: projeto('p1', 'Casa Alfa', '2027-03-10', etapa) }),
      )
      await page.route('**/api/projetos/p1/avancar', (route) => {
        etapa = 'ESTUDO_PRELIMINAR'
        return route.fulfill({ status: 409, json: { erro: 'etapa_desatualizada' } })
      })
      await page.goto('/projetos/p1')
      await page.getByRole('button', { name: 'Avançar para Estudo preliminar' }).click()
      await expect(page.getByRole('alert')).toHaveText('A etapa mudou. Veja a atual e tente de novo')
      await expect(page.getByRole('button', { name: 'Avançar para Anteprojeto' })).toBeVisible()
    })

    test('projeto inexistente mostra Projeto não encontrado', async ({ page }) => {
      await comSessao(page)
      await page.route('**/api/projetos/zzz', (route) =>
        route.fulfill({ status: 404, json: { erro: 'projeto_nao_encontrado' } }),
      )
      await page.goto('/projetos/zzz')
      await expect(page.getByRole('heading', { name: 'Projeto não encontrado' })).toBeVisible()
    })
  })
}

test('área aceita o jeito brasileiro de escrever número', () => {
  expect(numeroBR('1.234,50')).toBe(1234.5)
  expect(numeroBR('1.200')).toBe(1200)
  expect(numeroBR('120,5')).toBe(120.5)
  expect(numeroBR('120.5')).toBe(120.5)
  expect(numeroBR('80')).toBe(80)
  for (const invalido of ['', 'abc', '1,2,3', '12.34,5', '-5']) expect(numeroBR(invalido)).toBeNull()
})
