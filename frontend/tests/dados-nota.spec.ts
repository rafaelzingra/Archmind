import { expect, test } from '@playwright/test'
import { dataDoRegistro, erroArquivo, erroNumero, podeEmitirNota, textoServico } from '../src/paginas/dadosNota'
import type { Conta } from '../src/paginas/dinheiro'

const base: Conta = {
  id: 'c1',
  tipo: 'RECEBER',
  descricao: 'Parcela',
  contraparte: null,
  nome: 'Maria',
  valorCentavos: 100000,
  vencimento: '2027-01-10',
  baixada: true,
  projeto: null,
  parcela: null,
  nota: null,
}

test('texto do serviço', () => {
  expect(textoServico({ ...base, descricao: 'Consultoria' })).toBe('Projeto de arquitetura, Consultoria')
  const projeto = { id: 'p1', nome: 'Casa Jatobá', cliente: 'Helena' }
  expect(textoServico({ ...base, projeto, parcela: { numero: 3, total: 5 } })).toBe('Projeto de arquitetura, Casa Jatobá, parcela 3 de 5')
})

test('número da nota: de 1 a 30 caracteres depois do trim', () => {
  expect(erroNumero('123')).toBe('')
  expect(erroNumero('  7  ')).toBe('')
  expect(erroNumero('x'.repeat(30))).toBe('')
  expect(erroNumero('   ')).toBe('Informe o número da nota (até 30 caracteres)')
  expect(erroNumero('x'.repeat(31))).toBe('Informe o número da nota (até 30 caracteres)')
})

test('arquivo: só .pdf e até 50 MB; sem arquivo não há erro', () => {
  expect(erroArquivo(null)).toBe('')
  expect(erroArquivo({ name: 'Nota.PDF', size: 10 })).toBe('')
  expect(erroArquivo({ name: 'nota.txt', size: 10 })).toBe('Envie um arquivo PDF')
  expect(erroArquivo({ name: 'nota.pdf', size: 50 * 1024 * 1024 })).toBe('')
  expect(erroArquivo({ name: 'nota.pdf', size: 50 * 1024 * 1024 + 1 })).toBe('O PDF passa do limite')
})

test('botão de emitir: só conta a receber baixada e sem nota', () => {
  expect(podeEmitirNota(base)).toBe(true)
  expect(podeEmitirNota({ ...base, tipo: 'PAGAR' })).toBe(false)
  expect(podeEmitirNota({ ...base, baixada: false })).toBe(false)
  expect(podeEmitirNota({ ...base, nota: { numero: '1', registradaEm: '2027-01-12T10:00:00Z', temPdf: false } })).toBe(false)
})

test('data do registro em dia/mês/ano', () => {
  expect(dataDoRegistro('2027-01-12T15:00:00Z')).toBe('12/01/2027')
})
