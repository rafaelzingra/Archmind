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
  for (const f of ['ligar.mjs', 'trabalho.mjs']) cpSync(fileURLToPath(new URL(f, import.meta.url)), join(pasta, f))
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
