import { expect, test } from '@playwright/test'

test('mostra ok quando o servidor responde', async ({ page }) => {
  await page.route('**/api/saude', (route) =>
    route.fulfill({ status: 200, json: { status: 'ok', banco: 'ok' } }),
  )
  await page.goto('/estado')
  await expect(page.getByRole('status')).toContainText('ok')
})

test('mostra servidor indisponível quando responde 503', async ({ page }) => {
  await page.route('**/api/saude', (route) =>
    route.fulfill({ status: 503, json: { status: 'erro', banco: 'indisponivel' } }),
  )
  await page.goto('/estado')
  await expect(page.getByRole('status')).toContainText('servidor indisponível', { ignoreCase: true })
})
