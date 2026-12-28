import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// Um merge já deixou um bloco sem fechar: o build passa e as regras seguintes deixam de valer.
test('estilo.css fecha todos os blocos', () => {
  const css = readFileSync(new URL('../src/estilo.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  let aberto = 0
  for (const linha of css.split('\n')) {
    for (const c of linha) aberto += c === '{' ? 1 : c === '}' ? -1 : 0
    expect(aberto, linha).toBeGreaterThanOrEqual(0)
    // regra no começo da linha só pode vir fora de qualquer bloco
    if (/^[.#@a-z].*\{$/.test(linha)) expect(aberto, linha).toBe(1)
  }
  expect(aberto).toBe(0)
})
