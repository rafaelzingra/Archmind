import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { abertos, encerrarTudo, grupo, registrar } from './processos.mjs'

const vivo = (pid) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}
const ate = async (condicao, ms) => {
  const limite = Date.now() + ms
  while (Date.now() < limite) {
    if (condicao()) return true
    await new Promise((r) => setTimeout(r, 100))
  }
  return condicao()
}

test('encerrarTudo derruba o processo e o neto que ele abriu', { timeout: 20_000 }, async (t) => {
  const pasta = mkdtempSync(join(tmpdir(), 'processos-'))
  t.after(() => rmSync(pasta, { recursive: true, force: true }))
  const arquivo = join(pasta, 'pids')
  const neto = "require('fs').writeFileSync(" + JSON.stringify(arquivo + '.neto') + ", String(process.pid)); setTimeout(() => {}, 60000)"
  const filho = `const { spawn } = require('child_process')
spawn(process.execPath, ['-e', ${JSON.stringify(neto)}], { stdio: 'ignore' })
setTimeout(() => {}, 60000)`
  const p = registrar(spawn(process.execPath, ['-e', filho], { stdio: 'ignore', windowsHide: true, ...grupo }))
  assert.equal(abertos(), 1)
  assert.ok(await ate(() => existsSync(arquivo + '.neto'), 10_000), 'o neto subiu')
  const pidNeto = Number(readFileSync(arquivo + '.neto', 'utf8'))
  assert.ok(vivo(p.pid) && vivo(pidNeto))
  const inicio = Date.now()
  encerrarTudo()
  assert.ok(await ate(() => !vivo(p.pid) && !vivo(pidNeto), 5000), 'os dois saíram')
  assert.ok(Date.now() - inicio < 5000)
  assert.equal(abertos(), 0)
})
