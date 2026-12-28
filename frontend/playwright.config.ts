import { defineConfig } from '@playwright/test'

const porta = process.env.FRONTEND_PORT ?? '5173'
const url = `http://localhost:${porta}`

export default defineConfig({
  testDir: './tests',
  use: { baseURL: url },
  webServer: {
    command: 'npm run dev -- --strictPort',
    url,
    reuseExistingServer: !process.env.CI,
  },
})
