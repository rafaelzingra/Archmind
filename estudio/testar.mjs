#!/usr/bin/env node
// Roda um pedido de verdade com o Claude deste computador, sem o sistema no ar e sem tocar nos dados dela.
// Uso: node estudio/testar.mjs pedido.json pasta-de-saida (o caderno executivo sai em caderno.pdf)
// O pedido.json tem o que o sistema mandaria: { "agente", "pedido", "projeto": { "nome", "etapa", "areaM2" } } e,
// se precisar, "entregas", "rodada", "comentario" e "anterior". O agente de Instagram não tem projeto: use "projeto": null
// e "escritorio": { "projetos", "instagram", "proibidos" }, como a ponte entrega. Antes, gere o palco: npm --prefix frontend run palco
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const [pedido, destino] = process.argv.slice(2)
if (!pedido || !destino) {
  console.error('Uso: node estudio/testar.mjs pedido.json pasta-de-saida')
  process.exit(1)
}
const palco = fileURLToPath(new URL('../frontend/public/palco.html', import.meta.url))
if (!existsSync(palco)) {
  console.error('Falta o palco do 3D. Rode antes: npm --prefix frontend run palco')
  process.exit(1)
}
const saida = resolve(destino)
mkdirSync(saida, { recursive: true })
const trabalho = {
  id: `teste-${process.pid}`, vez: 'teste', agenteNome: 'Agente em teste', rodada: 1, comentario: null, anterior: null, arquivos: [], entregas: [],
  ...JSON.parse(readFileSync(pedido, 'utf8').replace(/^\uFEFF/, '')),
}

let dado = false
let programa
const inicio = Date.now()
const servidor = createServer((q, r) => {
  const partes = []
  q.on('data', (d) => partes.push(d))
  q.on('end', () => {
    const corpo = () => JSON.parse(Buffer.concat(partes).toString('utf8'))
    if (q.url === '/palco.html') return r.writeHead(200).end(readFileSync(palco))
    if (/\/caderno(\?|$)/.test(q.url)) {
      // O PDF do caderno executivo vai para a pasta de saída
      writeFileSync(join(saida, 'caderno.pdf'), Buffer.concat(partes))
      return r.writeHead(204).end()
    }
    if (q.url.endsWith('/passo')) console.log(`${Math.round((Date.now() - inicio) / 1000)} s  ${corpo().passo}`)
    if (q.url.endsWith('/proximo') && !dado) {
      dado = true
      return r.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(trabalho))
    }
    r.writeHead(204).end()
    if (!/\/(resultado|falha)$/.test(q.url)) return
    const { resultado, erro } = corpo()
    if (resultado?.cena) {
      writeFileSync(join(saida, 'cena.js'), resultado.cena.codigo)
      resultado.cena.fotos.forEach((f, i) => writeFileSync(join(saida, `foto-${String(i + 1).padStart(2, '0')}.jpg`), Buffer.from(f.jpeg, 'base64')))
      resultado.cena.fotos = resultado.cena.fotos.map((f) => f.nome)
    }
    writeFileSync(join(saida, 'resultado.json'), JSON.stringify(resultado ?? { erro }, null, 1))
    console.log(erro ? `Falhou: ${erro}` : `Pronto em ${Math.round((Date.now() - inicio) / 1000)} s: ${saida}`)
    // Dá tempo de o programa apagar a pasta do trabalho
    setTimeout(() => {
      programa.kill()
      process.exit(erro ? 1 : 0)
    }, 2000)
  })
})
servidor.listen(0, '127.0.0.1', () => {
  const endereco = `http://127.0.0.1:${servidor.address().port}`
  programa = spawn(process.execPath, [fileURLToPath(new URL('ligar.mjs', import.meta.url))], {
    env: { ...process.env, ARCHMIND_URL: endereco, ARCHMIND_TELA: endereco },
    stdio: 'inherit',
  })
  programa.on('close', (codigo) => process.exit(codigo ?? 1))
})
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => programa?.kill(s))
