import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { chmodSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const windows = process.platform === 'win32'

test('depois de uma atualização, a janela aberta passa a usar o programa novo', { timeout: 30_000 }, async (t) => {
  const pasta = mkdtempSync(join(tmpdir(), 'estudio-'))
  const servidor = createServer((_, r) => r.writeHead(204).end())
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
  for (const f of ['ligar.mjs', 'trabalho.mjs', 'fotos.mjs']) cpSync(fileURLToPath(new URL(f, import.meta.url)), join(pasta, f))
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
  for (const f of ['ligar.mjs', 'trabalho.mjs', 'fotos.mjs', 'cena.md']) cpSync(fileURLToPath(new URL(f, import.meta.url)), join(pasta, f))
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
