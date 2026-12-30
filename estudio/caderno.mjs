// Caderno executivo: confere o caderno.html do agente, monta no modelo e gera o PDF A3 e uma imagem por prancha
// no Edge ou Chrome deste computador. O HTML é conteúdo de agente: nada dele roda (ver lerCaderno e a CSP).
import { spawn, spawnSync } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const aqui = dirname(fileURLToPath(import.meta.url))
const windows = process.platform === 'win32'

export const TIPOS = ['capa', 'retirada', 'planta', 'paredes', 'pintura', 'teto', 'marcenaria', 'compras', 'montagem', 'aparelhos']
export const PRANCHAS_MINIMO = 3
export const PRANCHAS_MAXIMO = 24
const OBRIGATORIAS = ['capa', 'compras', 'montagem']

/** Domínios que o agente pode ler e linkar: as entradas WebFetch(domain:...) do trabalho.json. */
export function dominiosPermitidos(arquivo = join(aqui, '.claude', 'trabalho.json')) {
  const conf = JSON.parse(readFileSync(arquivo, 'utf8'))
  return (conf.permissions?.allow ?? []).map((a) => /^WebFetch\(domain:([^)]+)\)$/.exec(a)?.[1]?.toLowerCase()).filter(Boolean)
}

const LOCAL = /^(entregas|fotos)\/[^/\\?#:]+\.jpe?g$/i
const DADOS_IMAGEM = /^data:image\/(png|jpe?g|webp|gif);base64,/i

/** Endereço de link aceito: https e domínio da lista (ou subdomínio dele). */
export function linkPermitido(href, dominios) {
  let u
  try {
    u = new URL(href)
  } catch {
    return false
  }
  if (u.protocol !== 'https:' || u.username || u.password) return false
  const h = u.hostname.toLowerCase()
  return dominios.some((d) => h === d || h.endsWith(`.${d}`))
}

/**
 * Recusa o que o caderno.html não pode ter e confere as pranchas. Devolve { erros, pranchas: [{ tipo, titulo }] }.
 * `dominios`: lista de domínios dos links (padrão: a do trabalho.json).
 */
export function lerCaderno(html, { dominios = dominiosPermitidos() } = {}) {
  const erros = []
  const sem = html.replace(/<!--[\s\S]*?-->/g, '')
  for (const tag of ['script', 'iframe', 'object', 'embed', 'link', 'base', 'meta', 'form']) {
    if (new RegExp(`<\\s*${tag}\\b`, 'i').test(sem)) erros.push(`O caderno.html não pode ter <${tag}>. Use só HTML, CSS e SVG em linha.`)
  }
  if (/[\s"'/]on[a-z]+\s*=/i.test(sem)) erros.push('O caderno.html não pode ter atributos on...= (como onclick).')
  if (/javascript\s*:/i.test(sem)) erros.push('O caderno.html não pode ter javascript:.')
  if (/@import/i.test(sem)) erros.push('O caderno.html não pode ter @import.')
  for (const m of sem.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/gi)) {
    const alvo = m[2].trim()
    if (!(LOCAL.test(alvo) || DADOS_IMAGEM.test(alvo) || alvo.startsWith('#'))) erros.push(`url(${alvo.slice(0, 60)}) fora das pastas entregas/ e fotos/.`)
  }
  // Endereços de imagem e de link
  for (const m of sem.matchAll(/<([a-z][a-z0-9]*)\b([^>]*)>/gi)) {
    const tag = m[1].toLowerCase()
    for (const a of m[2].matchAll(/(?:^|[\s"'/])((?:xlink:)?(?:src|href|srcset|data|action|poster))\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
      const valor = (a[2] ?? a[3] ?? a[4] ?? '').trim()
      if (tag === 'a' && a[1].toLowerCase() === 'href') {
        if (!linkPermitido(valor, dominios)) erros.push(`O link ${valor.slice(0, 80)} não é de uma loja ou fabricante da lista. Só https e domínio da lista.`)
      } else if (!(LOCAL.test(valor) || DADOS_IMAGEM.test(valor) || valor.startsWith('#'))) {
        erros.push(`${a[1]}="${valor.slice(0, 60)}" fora das pastas entregas/ e fotos/.`)
      }
    }
  }
  // Só <section class="prancha"> na raiz
  const pranchas = []
  let fundo = 0
  let ultimo = 0
  let sobra = ''
  for (const m of sem.matchAll(/<(\/?)section\b([^>]*)>/gi)) {
    if (m[1] === '') {
      if (fundo === 0) {
        sobra += sem.slice(ultimo, m.index)
        const attrs = m[2]
        const classe = /\bclass\s*=\s*["']([^"']*)["']/i.exec(attrs)?.[1] ?? ''
        const tipo = /\bdata-tipo\s*=\s*["']([^"']*)["']/i.exec(attrs)?.[1] ?? ''
        const titulo = (/\bdata-titulo\s*=\s*["']([^"']*)["']/i.exec(attrs)?.[1] ?? '').replace(/&amp;/g, '&').trim()
        if (!classe.split(/\s+/).includes('prancha')) erros.push('Cada <section> do caderno precisa de class="prancha".')
        if (!TIPOS.includes(tipo)) erros.push(`data-tipo "${tipo}" não existe. Use: ${TIPOS.join(', ')}.`)
        if (!titulo) erros.push('Cada prancha precisa de data-titulo.')
        pranchas.push({ tipo, titulo })
      }
      fundo++
    } else {
      fundo--
      if (fundo === 0) ultimo = m.index + m[0].length
      if (fundo < 0) {
        erros.push('Há </section> sobrando.')
        fundo = 0
      }
    }
  }
  if (fundo !== 0) erros.push('Há <section> sem fechar.')
  sobra += sem.slice(ultimo)
  if (sobra.trim() !== '') erros.push('O caderno.html só pode ter <section class="prancha">, uma por página, e nada fora delas.')
  if (pranchas.length < PRANCHAS_MINIMO) erros.push(`O caderno precisa de pelo menos ${PRANCHAS_MINIMO} pranchas.`)
  if (pranchas.length > PRANCHAS_MAXIMO) erros.push(`O caderno passou de ${PRANCHAS_MAXIMO} pranchas. Junte ou tire.`)
  for (const t of OBRIGATORIAS) if (!pranchas.some((p) => p.tipo === t)) erros.push(`Falta a prancha de tipo "${t}".`)
  return { erros: [...new Set(erros)], pranchas }
}

const escapar = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** A letra vai dentro da página, porque o caderno roda sem rede. */
const fontes = () =>
  [400, 600, 700]
    .map((p) => `@font-face { font-family: Barlow; font-weight: ${p}; src: url(data:font/woff2;base64,${readFileSync(join(aqui, 'fontes', `barlow-${p}.woff2`)).toString('base64')}) format('woff2') }`)
    .join('\n')

/** Põe as pranchas no modelo. `projeto`: nome do projeto, que vai no rodapé de cada prancha. */
export function montarCaderno(html, modelo, { projeto = '', chave = '', nonce = '' } = {}) {
  const dados = JSON.stringify({ projeto, chave }).replace(/</g, '\\u003c')
  return modelo
    .replace('{{FONTES}}', () => fontes())
    .replace('{{PRANCHAS}}', () => html)
    .replace('{{PROJETO}}', () => escapar(projeto))
    .replace('{{DADOS}}', () => dados)
    .replace('{{NONCE}}', () => nonce)
}

function tipo(nome) {
  return nome.endsWith('.jpg') || nome.endsWith('.jpeg') ? 'image/jpeg' : 'application/octet-stream'
}

/** Páginas do PDF, contadas pelos objetos /Type /Page (não /Pages). */
export function contarPaginas(pdf) {
  return (pdf.toString('latin1').match(/\/Type\s*\/Page(?![a-zA-Z])/g) ?? []).length
}

function rodarNavegador(navegador, args, { aguardar, limiteMs }) {
  return new Promise((resolver, rejeitar) => {
    const p = spawn(navegador, args, { stdio: 'ignore', windowsHide: true })
    let fim = false
    const terminar = (v, erro) => {
      if (fim) return
      fim = true
      clearTimeout(limite)
      if (windows) spawnSync('taskkill', ['/pid', String(p.pid), '/T', '/F'], { stdio: 'ignore' })
      else p.kill('SIGKILL')
      erro ? rejeitar(erro) : resolver(v)
    }
    const limite = setTimeout(() => terminar(null, new Error('O navegador demorou demais para montar o caderno.')), limiteMs)
    p.on('error', (e) => terminar(null, new Error(`O navegador não abriu: ${e.message}`)))
    p.on('close', () => terminar(null, aguardar ? new Error('O navegador fechou antes de conferir o caderno.') : undefined))
    aguardar?.then((v) => terminar(v))
  })
}

/**
 * Monta o caderno.html da pasta no modelo, confere no navegador e gera `caderno.pdf` e `caderno-paginas/NN.png` na pasta.
 * Devolve { pdf, paginas, imagens, erros, avisos, pranchas, total, foraDoTotal, escalas }.
 */
export async function gerarCaderno(pasta, navegador, { projeto = '', modelo = join(aqui, 'caderno.html'), limiteMs = 120_000 } = {}) {
  const html = readFileSync(join(pasta, 'caderno.html'), 'utf8').replace(/^﻿/, '')
  const chave = randomUUID()
  const nonce = randomBytes(16).toString('base64')
  const pagina = montarCaderno(html, readFileSync(modelo, 'utf8'), { projeto, chave, nonce })
  const csp = `default-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src data:; script-src 'nonce-${nonce}'; connect-src 'self'`
  let responder
  const resposta = new Promise((r) => (responder = r))
  const servidor = createServer((pedido, r) => {
    const url = new URL(pedido.url, 'http://127.0.0.1')
    const caminho = decodeURIComponent(url.pathname)
    const midia = new RegExp(`^/${chave}/((?:entregas|fotos)/([^/\\\\]+\\.jpe?g))$`, 'i').exec(caminho)
    if (caminho === `/${chave}/`) {
      r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': csp }).end(pagina)
    } else if (midia && !midia[2].includes('..')) {
      const arquivo = join(pasta, midia[1])
      if (existsSync(arquivo)) r.writeHead(200, { 'Content-Type': tipo(arquivo) }).end(readFileSync(arquivo))
      else r.writeHead(404).end()
    } else if (caminho === `/${chave}/fim` && pedido.method === 'POST') {
      const partes = []
      pedido.on('data', (d) => partes.push(d))
      pedido.on('end', () => {
        r.writeHead(204).end()
        try {
          responder(JSON.parse(Buffer.concat(partes).toString('utf8')))
        } catch {
          responder({ erros: ['O navegador devolveu uma resposta quebrada'], avisos: [], pranchas: [] })
        }
      })
    } else r.writeHead(404).end()
  })
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${servidor.address().port}/${chave}/`
  const perfis = []
  const argsBase = () => {
    const perfil = mkdtempSync(join(tmpdir(), 'archmind-caderno-'))
    perfis.push(perfil)
    return [
      '--headless=new', `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions',
      '--disable-background-networking', '--disable-sync', '--no-proxy-server', '--hide-scrollbars',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
      ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
    ]
  }
  try {
    const conferencia = await rodarNavegador(navegador, [...argsBase(), '--window-size=1587,1123', `${base}?modo=conferir`], { aguardar: resposta, limiteMs })
    const saida = {
      erros: conferencia.erros ?? [],
      avisos: conferencia.avisos ?? [],
      pranchas: conferencia.pranchas ?? [],
      total: conferencia.total ?? null,
      foraDoTotal: conferencia.foraDoTotal ?? null,
      escalas: conferencia.escalas ?? [],
      pdf: null,
      paginas: 0,
      imagens: [],
    }
    // As imagens saem mesmo com erro: o agente corrige vendo a página
    const pastaImagens = join(pasta, 'caderno-paginas')
    rmSync(pastaImagens, { recursive: true, force: true })
    mkdirSync(pastaImagens)
    const todas = saida.pranchas.map((_, i) => join(pastaImagens, `${String(i + 1).padStart(2, '0')}.png`))
    const fila = [...todas.entries()]
    await Promise.all(
      Array.from({ length: Math.min(4, fila.length) }, async () => {
        for (let item = fila.shift(); item; item = fila.shift()) {
          const [i, arquivo] = item
          await rodarNavegador(navegador, [...argsBase(), '--window-size=1587,1123', '--virtual-time-budget=10000', `--screenshot=${arquivo}`, `${base}?modo=imagem&p=${i + 1}`], { limiteMs })
        }
      }),
    )
    saida.imagens = todas.filter((a) => existsSync(a))
    if (saida.imagens.length !== todas.length) saida.avisos.push(`Só ${saida.imagens.length} de ${todas.length} imagens das pranchas saíram.`)
    if (saida.erros.length > 0) return saida
    const pdf = join(pasta, 'caderno.pdf')
    rmSync(pdf, { force: true })
    await rodarNavegador(navegador, [...argsBase(), '--no-pdf-header-footer', '--virtual-time-budget=10000', `--print-to-pdf=${pdf}`, `${base}?modo=pdf`], { limiteMs })
    if (!existsSync(pdf)) {
      saida.erros.push('O navegador não gerou o PDF do caderno.')
      return saida
    }
    saida.paginas = contarPaginas(readFileSync(pdf))
    if (saida.paginas !== saida.pranchas.length) {
      saida.erros.push(`O PDF saiu com ${saida.paginas} páginas e o caderno tem ${saida.pranchas.length} pranchas: alguma prancha passou da página ou sobrou espaço. Confira as alturas.`)
      return saida
    }
    saida.pdf = pdf
    return saida
  } finally {
    servidor.close()
    servidor.closeAllConnections?.()
    for (const p of perfis) {
      try {
        rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
      } catch {
        // o navegador ainda segura um arquivo: a pasta é temporária
      }
    }
  }
}

