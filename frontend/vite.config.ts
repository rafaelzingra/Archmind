import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const porta = process.env.SERVER_PORT ?? '8080'
const alvo = process.env.API_URL ?? `http://localhost:${porta}`
// Mesmo padrão do backend: é o endereço dos links temporários dos arquivos, que a prévia do PDF abre num quadro.
const armazenamento = new URL(process.env.S3_PUBLIC_URL || `http://localhost:${process.env.S3_PORT || '8333'}`).origin

export default defineConfig({
  plugins: [
    react(),
    { name: 'armazenamento-na-csp', transformIndexHtml: (html) => html.replace('__ARMAZENAMENTO__', armazenamento) },
  ],
  server: {
    host: true,
    port: Number(process.env.FRONTEND_PORT ?? 5173),
    proxy: { '/api': { target: alvo, changeOrigin: false } },
  },
})
