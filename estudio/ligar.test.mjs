import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { chmodSync, cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { acharNavegador } from './fotos.mjs'

const windows = process.platform === 'win32'

test('depois de uma atualização, a janela aberta passa a usar o programa novo', { timeout: 30_000 }, async (t) => {
  const pasta = mkdtempSync(join(tmpdir(), 'estudio-'))
  const servidor = createServer((_, r) => r.writeHead(204).end())
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
  for (const f of ['ligar.mjs', 'trabalho.mjs', 'fotos.mjs', 'caderno.mjs', 'processos.mjs']) cpSync(fileURLToPath(new URL(f, import.meta.url)), join(pasta, f))
  writeFileSync(join(pasta, windows ? 'claude.cmd' : 'claude'), windows ? '@echo teste\r\n' : '#!/bin/sh\necho teste\n')
  if (!windows) chmodSync(join(pasta, 'claude'), 0o755)
  const env = { ...process.env, ARCHMIND_URL: `http://127.0.0.1:${servidor.address().port}` }
  const caminho = Object.keys(env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH'
  env[caminho] = `${pasta}${windows ? ';' : ':'}${env[caminho]}`
  const p = spawn(process.execPath, [join(pasta, 'ligar.mjs')], { env })
  t.after(async () => {
    const fim = new Promise((r) => p.once('close', r))
    p.kill()
    await fim
    servidor.close()
    rmSync(pasta, { recursive: true, force: true })
  })
  let saida = ''
  const ate = (trecho) =>
    new Promise((r) => {
      const conferir = () => saida.includes(trecho) && r()
      p.stdout.on('data', conferir)
      conferir()
    })
  p.stdout.on('data', (d) => (saida += d))
  await ate('Agentes do Estúdio ligados')
  const arquivo = join(pasta, 'ligar.mjs')
  writeFileSync(arquivo, readFileSync(arquivo, 'utf8').replace('Agentes do Estúdio ligados', 'Versão nova ligada'))
  await ate('Versão nova ligada')
  assert.match(saida, /O Archmind foi atualizado/)
})

test('o agente conserta o 3D que não monta, vê as fotos e entrega a última cena boa', { timeout: 60_000, skip: windows }, async (t) => {
  const pasta = mkdtempSync(join(tmpdir(), 'estudio-'))
  for (const f of ['ligar.mjs', 'trabalho.mjs', 'fotos.mjs', 'caderno.mjs', 'processos.mjs', 'cena.md']) cpSync(fileURLToPath(new URL(f, import.meta.url)), join(pasta, f))
  const programa = (nome, codigo) => {
    writeFileSync(join(pasta, nome), `#!${process.execPath}\n${codigo}`)
    chmodSync(join(pasta, nome), 0o755)
  }
  // Cada chamada grava a próxima versão da cena; a terceira, depois das fotos, estraga o que estava bom
  programa(
    'claude',
    `const fs = require('fs')
if (process.argv.includes('--version')) return console.log('teste')
const conta = ${JSON.stringify(join(pasta, 'conta'))}
const n = fs.existsSync(conta) ? Number(fs.readFileSync(conta, 'utf8')) + 1 : 1
fs.writeFileSync(conta, String(n))
fs.appendFileSync(${JSON.stringify(join(pasta, 'mensagens'))}, fs.readFileSync(0, 'utf8') + '\\n===\\n')
fs.writeFileSync('resultado.json', JSON.stringify({ resumo: 'Sala' }))
if (n <= 3) fs.writeFileSync('cena.js', 'export default function montar(k) { /* ' + ['quebrada', 'boa', 'quebrada de novo'][n - 1] + ' */ }')
console.log(JSON.stringify({ type: 'result', is_error: n > 3, result: 'fim' }))`,
  )
  programa(
    'navegador',
    `const url = process.argv.at(-1)
fetch(url + 'cena').then((r) => r.text()).then((cena) => fetch(url + 'fim', { method: 'POST', body: JSON.stringify(
  cena.includes('quebrada') ? { erro: 'x is not defined (linha 1 da cena.js)' } : { avisos: ['"mesa" passa 0.20 m para fora do ambiente'], fotos: [{ nome: 'Entrada', dados: 'data:image/jpeg;base64,AAAA' }] }) }))
setTimeout(() => {}, 5000)`,
  )
  const trabalho = {
    id: 't1', vez: 'v1', agente: 'design-3d', agenteNome: 'Agente de design 3D', pedido: 'Sala', rodada: 1,
    comentario: null, anterior: null, projeto: { nome: 'Casa', etapa: 'ANTEPROJETO' }, arquivos: [], entregas: [],
  }
  let dado = false
  let receber
  const entrega = new Promise((r) => (receber = r))
  const servidor = createServer((q, r) => {
    let corpo = ''
    q.on('data', (d) => (corpo += d))
    q.on('end', () => {
      if (q.url === '/palco.html') return r.writeHead(200).end('<!doctype html>')
      if (/\/(resultado|falha)$/.test(q.url)) receber({ url: q.url, corpo: JSON.parse(corpo) })
      if (!q.url.endsWith('/proximo') || dado) return r.writeHead(204).end()
      dado = true
      r.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(trabalho))
    })
  })
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
  const endereco = `http://127.0.0.1:${servidor.address().port}`
  const env = { ...process.env, PATH: `${pasta}:${process.env.PATH}`, ARCHMIND_URL: endereco, ARCHMIND_TELA: endereco, ARCHMIND_NAVEGADOR: join(pasta, 'navegador') }
  const p = spawn(process.execPath, [join(pasta, 'ligar.mjs')], { env, stdio: 'ignore' })
  t.after(async () => {
    const fim = new Promise((r) => p.once('close', r))
    p.kill()
    await fim
    servidor.close()
    rmSync(pasta, { recursive: true, force: true })
  })
  const { url, corpo } = await entrega
  assert.match(url, /resultado$/)
  assert.match(corpo.resultado.cena.codigo, /\/\* boa \*\//)
  assert.deepEqual(corpo.resultado.cena.fotos, [{ nome: 'Entrada', versao: null, jpeg: 'AAAA' }])
  const mensagens = readFileSync(join(pasta, 'mensagens'), 'utf8').split('\n===\n')
  assert.match(mensagens[1], /não montou: x is not defined \(linha 1 da cena\.js\)/)
  assert.match(mensagens[2], /fotos\/01 Entrada\.jpg[\s\S]*"mesa" passa 0\.20 m/)
})

// Caderno executivo: o agente real é trocado por um programa que grava os arquivos
const CADERNO_PRANCHAS = ['capa', 'compras', 'montagem'].map((t) => ({ tipo: t, titulo: t }))
const CADERNO = ['capa', 'compras', 'montagem']
  .map((t) => `<section class="prancha" data-tipo="${t}" data-titulo="${t}"><p>${t}</p></section>`)
  .join('')

/** Pasta com o programa copiado, um "claude" de mentira em JavaScript e o servidor do sistema, que guarda o que recebe. */
async function ambienteDoCaderno(t, { navegador = null, agente = 'projeto-executivo', cenas = ['quebrada', 'boa'], caderno409 = false } = {}) {
  const pasta = mkdtempSync(join(tmpdir(), 'estudio-'))
  for (const f of ['ligar.mjs', 'trabalho.mjs', 'fotos.mjs', 'caderno.mjs', 'processos.mjs', 'caderno.html', 'caderno.md', 'cena.md']) cpSync(fileURLToPath(new URL(f, import.meta.url)), join(pasta, f))
  cpSync(fileURLToPath(new URL('.claude', import.meta.url)), join(pasta, '.claude'), { recursive: true })
  cpSync(fileURLToPath(new URL('fontes', import.meta.url)), join(pasta, 'fontes'), { recursive: true })
  const js = (nome, codigo) => {
    writeFileSync(join(pasta, nome), codigo)
    return join(pasta, nome)
  }
  const claude = js('claude-falso.js', `const fs = require('fs')
if (process.argv.includes('--version')) { console.log('teste'); process.exit(0) }
const n = fs.existsSync(${JSON.stringify(join(pasta, 'conta'))}) ? Number(fs.readFileSync(${JSON.stringify(join(pasta, 'conta'))}, 'utf8')) + 1 : 1
fs.writeFileSync(${JSON.stringify(join(pasta, 'conta'))}, String(n))
fs.appendFileSync(${JSON.stringify(join(pasta, 'mensagens'))}, fs.readFileSync(0, 'utf8') + '\\n===\\n')
fs.writeFileSync('resultado.json', JSON.stringify({ resumo: 'Caderno', caderno: { paginas: 99, pranchas: [], total: 'inventado' } }))
fs.writeFileSync('caderno.html', ${JSON.stringify(CADERNO)})
if (${JSON.stringify(navegador !== null)}) fs.writeFileSync('cena.js', 'export default function montar(k) { /* ' + ${JSON.stringify(cenas)}[Math.min(n, ${cenas.length}) - 1] + ' */ }')
console.log(JSON.stringify({ type: 'result', is_error: false, result: 'fim' }))`)
  if (windows) writeFileSync(join(pasta, 'claude.cmd'), `@"${process.execPath}" "${claude}" %*\r\n`)
  else {
    writeFileSync(join(pasta, 'claude'), `#!/bin/sh\nexec "${process.execPath}" "${claude}" "$@"\n`)
    chmodSync(join(pasta, 'claude'), 0o755)
  }
  if (navegador) {
    writeFileSync(join(pasta, 'navegador'), `#!${process.execPath}\n${navegador(pasta)}`)
    chmodSync(join(pasta, 'navegador'), 0o755)
  }
  const recebido = { caderno: null, resultado: null, falha: null, cadernoAntes: false, cadernoTentado: false }
  let dado = false
  let pronto
  const fim = new Promise((r) => (pronto = r))
  const servidor = createServer((q, r) => {
    const partes = []
    q.on('data', (d) => partes.push(d))
    q.on('end', () => {
      const corpo = Buffer.concat(partes)
      if (q.url === '/palco.html') return r.writeHead(200).end('<!doctype html>')
      if (/\/caderno\?vez=v1$/.test(q.url)) {
        recebido.caderno = corpo
        recebido.cadernoTentado = true
        if (caderno409) return r.writeHead(409).end()
      }
      if (/\/resultado$/.test(q.url)) {
        recebido.resultado = JSON.parse(corpo.toString('utf8')).resultado
        recebido.cadernoAntes = recebido.caderno !== null
        pronto()
      }
      if (/\/falha$/.test(q.url)) {
        recebido.falha = JSON.parse(corpo.toString('utf8')).erro
        pronto()
      }
      if (!q.url.endsWith('/proximo') || dado) return r.writeHead(204).end()
      dado = true
      r.writeHead(200, { 'Content-Type': 'application/json' }).end(
        JSON.stringify({ id: 't1', vez: 'v1', agente, agenteNome: 'Agente', pedido: 'Caderno', rodada: 1, comentario: null, anterior: null, projeto: { nome: 'Casa Jatobá', etapa: 'EXECUTIVO' }, arquivos: [], entregas: [] }),
      )
    })
  })
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
  const endereco = `http://127.0.0.1:${servidor.address().port}`
  const caminho = Object.keys(process.env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH'
  const env = { ...process.env, [caminho]: `${pasta}${windows ? ';' : ':'}${process.env[caminho]}`, ARCHMIND_URL: endereco, ARCHMIND_TELA: endereco }
  if (navegador) env.ARCHMIND_NAVEGADOR = join(pasta, 'navegador')
  const p = spawn(process.execPath, [join(pasta, 'ligar.mjs')], { env, stdio: 'ignore' })
  t.after(async () => {
    const saiu = new Promise((r) => p.once('close', r))
    p.kill()
    await saiu
    servidor.close()
    rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  })
  const mensagens = () => readFileSync(join(pasta, 'mensagens'), 'utf8').split('\n===\n')
  return { pasta, fim, recebido, mensagens }
}

test('o caderno vai para o sistema antes do resultado, e o que o agente disser sobre ele é descartado', { timeout: 180_000, skip: !acharNavegador() && 'sem Edge nem Chrome' }, async (t) => {
  const a = await ambienteDoCaderno(t)
  await a.fim
  assert.equal(a.recebido.falha, null)
  assert.equal(a.recebido.cadernoAntes, true)
  assert.equal(a.recebido.caderno.subarray(0, 5).toString(), '%PDF-')
  assert.deepEqual(a.recebido.resultado.caderno.pranchas, CADERNO_PRANCHAS)
  assert.equal(a.recebido.resultado.caderno.paginas, 3)
  assert.notEqual(a.recebido.resultado.caderno.total, 'inventado')
  const m = a.mensagens()
  assert.match(m[0], /caderno\.html/)
  assert.match(m[1], /O seu caderno montou[\s\S]*caderno-paginas\/01\.png[\s\S]*caderno-paginas\/03\.png/)
})

test('o caderno.html em outro agente é erro', { timeout: 60_000 }, async (t) => {
  const a = await ambienteDoCaderno(t, { agente: 'design-3d' })
  await a.fim
  assert.match(a.mensagens()[1], /só vale no agente de projeto executivo/)
  assert.equal(a.recebido.caderno, null)
})

const NAVEGADOR_FALSO = (pasta) => `const fs = require('fs')
const args = process.argv.slice(2)
const url = args.at(-1)
const log = (x) => fs.appendFileSync(${JSON.stringify(join(pasta, 'ordem'))}, x + '\\n')
const pdf = args.find((x) => x.startsWith('--print-to-pdf='))
const foto = args.find((x) => x.startsWith('--screenshot='))
if (pdf) { log('pdf'); fs.writeFileSync(pdf.slice(15), '%PDF-1.4\\n/Type /Page\\n/Type /Page\\n/Type /Page\\n'); process.exit(0) }
if (foto) { fs.writeFileSync(foto.slice(13), 'png'); process.exit(0) }
const quadro = { erros: [], avisos: [], pranchas: ${JSON.stringify(CADERNO_PRANCHAS)}, total: 'R$ 10' }
if (url.includes('modo=conferir')) { log('caderno'); fetch(url.split('?')[0] + 'fim', { method: 'POST', body: JSON.stringify(quadro) }) }
else {
  log('fotos')
  fetch(url + 'cena').then((r) => r.text()).then((cena) => fetch(url + 'fim', { method: 'POST', body: JSON.stringify(
    cena.includes('quebrada') ? { erro: 'x is not defined' } : { avisos: [], fotos: [{ nome: 'Entrada', dados: 'data:image/jpeg;base64,AAAA' }] }) }))
}
setTimeout(() => {}, 5000)`

test('ordem: cena, fotos, caderno, e o caderno só segue se a cena montou', { timeout: 120_000, skip: windows }, async (t) => {
  const a = await ambienteDoCaderno(t, {
    navegador: NAVEGADOR_FALSO,
  })
  await a.fim
  assert.equal(a.recebido.falha, null)
  const ordem = readFileSync(join(a.pasta, 'ordem'), 'utf8').trim().split('\n')
  assert.deepEqual(ordem.slice(0, 4), ['fotos', 'fotos', 'caderno', 'pdf'])
  assert.equal(a.recebido.resultado.caderno.paginas, 3)
  assert.match(a.mensagens()[2], /fotos\/01 Entrada\.jpg[\s\S]*O seu caderno montou/)
})

test('fotos refeitas pedem o caderno de novo, mesmo com o caderno.html igual', { timeout: 120_000, skip: windows }, async (t) => {
  const a = await ambienteDoCaderno(t, { cenas: ['boa', 'boa2'], navegador: NAVEGADOR_FALSO })
  await a.fim
  assert.equal(a.recebido.falha, null)
  const ordem = readFileSync(join(a.pasta, 'ordem'), 'utf8').trim().split('\n')
  assert.deepEqual(ordem.slice(0, 6), ['fotos', 'caderno', 'pdf', 'fotos', 'caderno', 'pdf'])
})

// Parar o trabalho pela tela: o sistema passa a responder 409 e o programa encerra tudo
const vivoPid = (pid) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}
const aguardar = async (condicao, ms) => {
  const limite = Date.now() + ms
  while (Date.now() < limite) {
    if (condicao()) return true
    await new Promise((r) => setTimeout(r, 100))
  }
  return condicao()
}

/** Programa copiado, "claude" de mentira (JavaScript) e um servidor do sistema que responde o que o teste mandar. */
async function ambienteDeParar(t, { codigoDoClaude, responder, agente = 'arquitetura', navegador = null }) {
  const pasta = mkdtempSync(join(tmpdir(), 'estudio-'))
  for (const f of ['ligar.mjs', 'trabalho.mjs', 'fotos.mjs', 'caderno.mjs', 'processos.mjs', 'cena.md']) cpSync(fileURLToPath(new URL(f, import.meta.url)), join(pasta, f))
  writeFileSync(join(pasta, 'claude-falso.js'), `const fs = require('fs')
if (process.argv.includes('--version')) { console.log('teste'); process.exit(0) }
${codigoDoClaude}`)
  if (navegador) {
    writeFileSync(join(pasta, 'navegador'), `#!${process.execPath}\n${navegador}`)
    chmodSync(join(pasta, 'navegador'), 0o755)
  }
  const claude = join(pasta, 'claude-falso.js')
  if (windows) writeFileSync(join(pasta, 'claude.cmd'), `@"${process.execPath}" "${claude}" %*\r\n`)
  else {
    writeFileSync(join(pasta, 'claude'), `#!/bin/sh\nexec "${process.execPath}" "${claude}" "$@"\n`)
    chmodSync(join(pasta, 'claude'), 0o755)
  }
  const visto = { proximo: 0, resultado: 0, falha: 0 }
  const servidor = createServer((q, r) => {
    q.resume()
    q.on('end', () => {
      if (q.url === '/palco.html') return r.writeHead(200).end('<!doctype html>')
      if (q.url.endsWith('/proximo')) {
        visto.proximo++
        if (visto.proximo > 1) return r.writeHead(204).end()
        return r.writeHead(200, { 'Content-Type': 'application/json' }).end(
          JSON.stringify({ id: 't1', vez: 'v1', agente, agenteNome: 'Agente', pedido: 'Sala', rodada: 1, comentario: null, anterior: null, projeto: { nome: 'Casa', etapa: 'ANTEPROJETO' }, arquivos: [], entregas: [] }),
        )
      }
      if (q.url.endsWith('/resultado')) visto.resultado++
      if (q.url.endsWith('/falha')) visto.falha++
      r.writeHead(responder(q.url)).end()
    })
  })
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
  const endereco = `http://127.0.0.1:${servidor.address().port}`
  const caminho = Object.keys(process.env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH'
  const env = { ...process.env, [caminho]: `${pasta}${windows ? ';' : ':'}${process.env[caminho]}`, ARCHMIND_URL: endereco, ARCHMIND_TELA: endereco }
  if (navegador) env.ARCHMIND_NAVEGADOR = join(pasta, 'navegador')
  const p = spawn(process.execPath, [join(pasta, 'ligar.mjs')], { env, stdio: 'ignore' })
  t.after(async () => {
    const saiu = new Promise((r) => p.once('close', r))
    p.kill()
    await saiu
    servidor.close()
    rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  })
  return { pasta, visto }
}

test('parar: o Claude e o que ele abriu saem em até 5 s, a pasta some, nada é enviado e segue para o próximo pedido', { timeout: 60_000 }, async (t) => {
  const pasta0 = mkdtempSync(join(tmpdir(), 'pids-'))
  t.after(() => rmSync(pasta0, { recursive: true, force: true }))
  const pids = join(pasta0, 'pids')
  const a = await ambienteDeParar(t, {
    codigoDoClaude: `const { spawn } = require('child_process')
const neto = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)'], { stdio: 'ignore' })
fs.writeFileSync(${JSON.stringify(pids)}, process.pid + ',' + neto.pid)
setTimeout(() => {}, 60000)`,
    responder: (url) => (url.endsWith('/passo') ? 409 : 204),
  })
  assert.ok(await aguardar(() => existsSync(pids), 20_000), 'o Claude de mentira subiu')
  const [claude, neto] = readFileSync(pids, 'utf8').split(',').map(Number)
  assert.ok(await aguardar(() => !vivoPid(claude) && !vivoPid(neto), 8000), 'o Claude e o processo dele saíram')
  assert.ok(await aguardar(() => !existsSync(join(a.pasta, 'trabalhos', 't1')), 8000), 'a pasta do trabalho foi apagada')
  assert.ok(await aguardar(() => a.visto.proximo >= 2, 8000), 'segue para o próximo pedido')
  assert.equal(a.visto.resultado, 0)
  assert.equal(a.visto.falha, 0)
})

test('parar durante o envio: 409 no resultado não vira falha e a pasta é apagada', { timeout: 60_000 }, async (t) => {
  const a = await ambienteDeParar(t, {
    codigoDoClaude: `fs.writeFileSync('resultado.json', JSON.stringify({ resumo: 'Sala' }))
console.log(JSON.stringify({ type: 'result', is_error: false, result: 'fim' }))`,
    responder: (url) => (url.endsWith('/resultado') ? 409 : 204),
  })
  assert.ok(await aguardar(() => a.visto.resultado === 1, 30_000), 'o resultado foi enviado')
  assert.ok(await aguardar(() => !existsSync(join(a.pasta, 'trabalhos', 't1')), 8000), 'a pasta do trabalho foi apagada')
  assert.ok(await aguardar(() => a.visto.proximo >= 2, 8000))
  assert.equal(a.visto.falha, 0)
})

test('parar durante o 3D: o navegador falso e o processo que ele abriu são encerrados', { timeout: 60_000, skip: windows && 'o navegador falso é um script com shebang' }, async (t) => {
  const pasta0 = mkdtempSync(join(tmpdir(), 'pids-'))
  t.after(() => rmSync(pasta0, { recursive: true, force: true }))
  const pids = join(pasta0, 'pids')
  const a = await ambienteDeParar(t, {
    agente: 'design-3d',
    codigoDoClaude: `fs.writeFileSync('resultado.json', JSON.stringify({ resumo: 'Sala' }))
fs.writeFileSync('cena.js', 'export default function montar(k) { /* boa */ }')
console.log(JSON.stringify({ type: 'result', is_error: false, result: 'fim' }))`,
    navegador: `const fs = require('fs')
const neto = require('child_process').spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)'], { stdio: 'ignore' })
fs.writeFileSync(${JSON.stringify(pids)}, process.pid + ',' + neto.pid)
setTimeout(() => {}, 60000)`,
    // O "parar" só chega depois que o navegador falso já subiu: o aviso de passo "Conferindo o 3D" sai
    // antes de o navegador abrir, e um 409 imediato o mataria no nascimento (corrida no Linux).
    responder: (url) => (url.endsWith('/passo') && existsSync(pids) ? 409 : 204),
  })
  assert.ok(await aguardar(() => existsSync(pids), 20_000), 'o navegador falso subiu')
  const [navegador, neto] = readFileSync(pids, 'utf8').split(',').map(Number)
  assert.ok(await aguardar(() => !vivoPid(navegador) && !vivoPid(neto), 8000), 'o navegador e o processo dele saíram')
  assert.ok(await aguardar(() => !existsSync(join(a.pasta, 'trabalhos', 't1')), 8000), 'a pasta do trabalho foi apagada')
  assert.equal(a.visto.resultado, 0)
  assert.equal(a.visto.falha, 0)
})

test('parar durante o envio do caderno: 409 no PDF não vira falha e a pasta é apagada', { timeout: 180_000, skip: !acharNavegador() && 'sem Edge nem Chrome' }, async (t) => {
  const a = await ambienteDoCaderno(t, { caderno409: true })
  assert.ok(await aguardar(() => a.recebido.cadernoTentado, 150_000), 'o PDF foi enviado')
  assert.ok(await aguardar(() => !existsSync(join(a.pasta, 'trabalhos', 't1')), 10_000), 'a pasta do trabalho foi apagada')
  await new Promise((r) => setTimeout(r, 1000))
  assert.equal(a.recebido.falha, null)
  assert.equal(a.recebido.resultado, null)
})
