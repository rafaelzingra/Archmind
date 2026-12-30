// Monta a cena 3D do agente em um navegador invisível deste computador e devolve fotos, para ele ver o que fez.
// A cena é código que não escrevemos: ela roda dentro do palco, em um quadro isolado e sem rede.
import { spawn, spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const windows = process.platform === 'win32'

/** Edge ou Chrome já instalado. O Windows sempre traz o Edge. */
export function acharNavegador(env = process.env) {
  if (env.ARCHMIND_NAVEGADOR) return env.ARCHMIND_NAVEGADOR
  const pastas = [env['ProgramFiles(x86)'], env.ProgramFiles, env.LOCALAPPDATA].filter(Boolean)
  const lugares = windows
    ? pastas.flatMap((p) => [join(p, 'Microsoft', 'Edge', 'Application', 'msedge.exe'), join(p, 'Google', 'Chrome', 'Application', 'chrome.exe')])
    : [
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
      ]
  return lugares.find((l) => existsSync(l)) ?? null
}

const pagina = (chave) => `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="frame-src 'self'">
<iframe id="q" sandbox="allow-scripts" src="/palco.html" style="width:1200px;height:800px;border:0"></iframe>
<script>
const q = document.getElementById('q')
const contar = (r) => fetch('/${chave}/fim', { method: 'POST', body: JSON.stringify(r) })
let avisos = []
let versoes = []
addEventListener('message', async (e) => {
  if (e.source !== q.contentWindow) return
  const m = e.data
  if (m.tipo === 'pronto') q.contentWindow.postMessage({ tipo: 'cena', codigo: await (await fetch('/${chave}/cena')).text() }, '*')
  if (m.tipo === 'montada') { avisos = m.avisos; versoes = m.versoes ?? []; q.contentWindow.postMessage({ tipo: 'fotografar' }, '*') }
  if (m.tipo === 'fotos') contar({ fotos: m.fotos, avisos, versoes })
  if (m.tipo === 'erro') contar({ erro: m.mensagem })
})
</script>`

/** Devolve { fotos: [{ nome, jpeg, versao, noturna }], versoes, avisos } ou { erro }, com a frase para o agente corrigir. */
export async function fotografar(cena, palco, navegador, { limiteMs = 180_000 } = {}) {
  const chave = randomUUID()
  const perfil = mkdtempSync(join(tmpdir(), 'archmind-3d-'))
  let responder
  const resposta = new Promise((r) => (responder = r))
  const servidor = createServer((pedido, r) => {
    const html = { 'Content-Type': 'text/html; charset=utf-8' }
    if (pedido.url === `/${chave}/`) r.writeHead(200, html).end(pagina(chave))
    else if (pedido.url === '/palco.html') r.writeHead(200, html).end(palco)
    else if (pedido.url === `/${chave}/cena`) r.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end(cena)
    else if (pedido.url === `/${chave}/fim` && pedido.method === 'POST') {
      const partes = []
      pedido.on('data', (d) => partes.push(d))
      pedido.on('end', () => {
        r.writeHead(204).end()
        try {
          responder(JSON.parse(Buffer.concat(partes).toString('utf8')))
        } catch {
          responder({ falha: 'O navegador devolveu uma resposta quebrada' })
        }
      })
    } else r.writeHead(404).end()
  })
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
  const args = [
    '--headless=new', `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--disable-background-networking', '--disable-sync', '--no-proxy-server', '--enable-unsafe-swiftshader', '--window-size=1280,900',
    // Dentro de um contêiner, como nos testes, o Chrome não abre com o próprio isolamento
    ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
    `http://127.0.0.1:${servidor.address().port}/${chave}/`,
  ]
  const p = spawn(navegador, args, { stdio: 'ignore', windowsHide: true })
  p.on('error', (e) => responder({ falha: `O navegador não abriu: ${e.message}` }))
  p.on('close', () => responder({ falha: 'O navegador fechou antes da hora' }))
  const limite = setTimeout(() => responder({ erro: 'A cena demorou demais para montar. Deixe mais leve: menos peças e menos segmentos.' }), limiteMs)
  try {
    const r = await resposta
    if (r.falha) throw new Error(r.falha)
    if (r.erro) return { erro: r.erro }
    return { avisos: r.avisos ?? [], versoes: r.versoes ?? [], fotos: r.fotos.map((f) => ({ nome: f.nome, versao: f.versao ?? null, noturna: f.noturna === true, jpeg: Buffer.from(f.dados.split(',')[1], 'base64') })) }
  } finally {
    clearTimeout(limite)
    if (windows) spawnSync('taskkill', ['/pid', String(p.pid), '/T', '/F'], { stdio: 'ignore' })
    else p.kill('SIGKILL')
    servidor.close()
    servidor.closeAllConnections?.()
    try {
      rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
    } catch {
      // o navegador ainda segura um arquivo: a pasta é temporária
    }
  }
}
