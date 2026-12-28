import { expect, test, type Page } from '@playwright/test'

const ARQUITETA = { id: '1', nome: 'Arquiteta', email: 'arquiteta@localhost', papel: 'TITULAR', escritorio: 'Escritório', semLogin: true }

async function servidor(page: Page) {
  await page.route('**/api/**', (route) => route.fulfill({ status: 200, json: [] }))
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: ARQUITETA }))
}

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 800 }],
  ['celular', { width: 390, height: 800 }],
] as const) {
  test.describe(`sem login no ${nome}`, () => {
    test.use({ viewport })

    test('abre direto, sem Sair e sem Equipe', async ({ page }) => {
      await servidor(page)
      await page.goto('/')
      await expect(page).toHaveURL(/\/painel$/)
      const mais = page.getByRole('button', { name: 'Mais' })
      if (nome === 'celular') await mais.click()
      await expect(page.getByRole('link', { name: 'Financeiro' })).toBeVisible()
      await expect(page.getByRole('link', { name: 'Equipe' })).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Sair' })).toHaveCount(0)
    })
  })
}

test('telas de entrada, convite e equipe levam ao painel', async ({ page }) => {
  await servidor(page)
  for (const caminho of ['/entrar', '/criar-conta', '/convite/abc', '/equipe']) {
    await page.goto(caminho)
    await expect(page).toHaveURL(/\/painel$/)
  }
})

test('servidor ainda subindo não mostra a tela de entrada e abre sozinho', async ({ page }) => {
  await servidor(page)
  let vezes = 0
  await page.route('**/api/sessao', (route) =>
    ++vezes < 3 ? route.fulfill({ status: 502, body: '' }) : route.fulfill({ status: 200, json: ARQUITETA }),
  )
  await page.goto('/projetos')
  await expect(page.getByRole('status')).toBeVisible()
  await expect(page).toHaveURL(/\/projetos$/)
  await expect(page.getByRole('heading', { name: 'Projetos' })).toBeVisible({ timeout: 8000 })
})
