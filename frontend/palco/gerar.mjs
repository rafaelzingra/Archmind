// Junta o palco do 3D em um arquivo só, public/palco.html. A tela e o estudio/ligar.mjs usam o mesmo arquivo.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const aqui = (c) => fileURLToPath(new URL(c, import.meta.url))
const [saida] = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'warn',
  build: { write: false, minify: true, lib: { entry: aqui('palco.js'), formats: ['iife'], name: 'Palco' } },
})
const codigo = saida.output[0].code.replace(/<\/script/gi, '<\\/script')
mkdirSync(aqui('../public'), { recursive: true })
// Troca por função: o código tem cifrões, que o replace interpretaria
const html = readFileSync(aqui('palco.html'), 'utf8').replace('<!-- palco.js -->', () => `<script>${codigo}</script>`)
writeFileSync(aqui('../public/palco.html'), html)
