import { defineConfig } from '@playwright/test'

const porta = process.env.FRONTEND_PORT ?? '5173'
const url = `http://localhost:${porta}`

export default defineConfig({
  testDir: './tests',
  // Tela quebrada derruba todos os testes: no computador, para nas primeiras falhas. O CI roda até o fim.
  maxFailures: process.env.CI ? 0 : 5,
  // Sem isto, cada clique em algo que não existe espera os 30 s do teste.
  use: { baseURL: url, actionTimeout: 5000 },
  webServer: {
    command: 'npm run dev -- --strictPort',
    url,
    reuseExistingServer: !process.env.CI,
  },
})
