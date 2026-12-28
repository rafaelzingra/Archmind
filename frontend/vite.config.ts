import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const porta = process.env.SERVER_PORT ?? '8080'
const alvo = process.env.API_URL ?? `http://localhost:${porta}`

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: Number(process.env.FRONTEND_PORT ?? 5173),
    proxy: { '/api': { target: alvo, changeOrigin: false } },
  },
})
