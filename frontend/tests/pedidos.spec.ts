import { expect, test } from '@playwright/test'
import { centavos, chegouHa, dataCurta, prazoFrase, proximoDiaUtil, reais, somaCentavos, type Cotacao } from '../src/paginas/pedidos'

test('reais formata centavos inteiros com duas casas e milhar', () => {
  expect(reais(0)).toBe('R$ 0,00')
  expect(reais(5)).toBe('R$ 0,05')
  expect(reais(1200000)).toBe('R$ 12.000,00')
  expect(reais(123456789)).toBe('R$ 1.234.567,89')
  expect(reais(9999999999)).toBe('R$ 99.999.999,99')
})

test('centavos converte por texto, sem erro de arredondamento (K4)', () => {
  expect(centavos('')).toBe(0)
  expect(centavos('  ')).toBe(0)
  expect(centavos('12000')).toBe(1200000)
  expect(centavos('12.000')).toBe(1200000)
  expect(centavos('12.000,50')).toBe(1200050)
  expect(centavos('R$ 1.234,56')).toBe(123456)
  expect(centavos('19,90')).toBe(1990)
  expect(centavos('19.90')).toBe(1990)
  expect(centavos('0,29')).toBe(29)
  expect(centavos('1,1')).toBe(110)
  expect(centavos('4,35')).toBe(435)
  expect(centavos('1,005')).toBeNull() // três casas: erro, nunca arredonda
  expect(centavos('99.999.999,99')).toBe(9999999999)
  expect(centavos('100.000.000')).toBeNull()
  for (const ruim of ['-1', 'abc', '1,2,3', '12.34.5', '1e3']) expect(centavos(ruim)).toBeNull()
})

test('reais e centavos fazem o caminho de ida e volta', () => {
  for (const c of [0, 1, 99, 100, 1990, 123456, 9999999999]) {
    expect(centavos(reais(c).replace('R$ ', ''))).toBe(c)
  }
})

test('somaCentavos soma só o que foi informado', () => {
  expect(somaCentavos({ levantamento: 100, estudo: null, anteprojeto: 250, executivo: 5 })).toBe(355)
  expect(somaCentavos({ levantamento: null, estudo: null, anteprojeto: null, executivo: null })).toBe(0)
})

test('proximoDiaUtil pula sábado e domingo (R5)', () => {
  expect(proximoDiaUtil('2027-01-13')).toBe('2027-01-14') // quarta
  expect(proximoDiaUtil('2027-01-15')).toBe('2027-01-18') // sexta
  expect(proximoDiaUtil('2027-01-16')).toBe('2027-01-18') // sábado
  expect(proximoDiaUtil('2027-01-17')).toBe('2027-01-18') // domingo
  expect(proximoDiaUtil('2026-12-31')).toBe('2027-01-01') // virada de ano (sexta)
})

test('frases do grupo', () => {
  const c = (criadoEm: string) => ({ criadoEm }) as Cotacao
  const agora = new Date(2027, 0, 13, 15, 0, 0)
  expect(chegouHa(c(new Date(2027, 0, 13, 14, 59, 40).toISOString()), agora)).toBe('Chegou agora')
  expect(chegouHa(c(new Date(2027, 0, 13, 14, 20, 0).toISOString()), agora)).toBe('Chegou há 40 minutos')
  expect(chegouHa(c(new Date(2027, 0, 13, 13, 0, 0).toISOString()), agora)).toBe('Chegou há 2 horas')
  expect(chegouHa(c(new Date(2027, 0, 13, 14, 0, 0).toISOString()), agora)).toBe('Chegou há 1 hora')
  expect(prazoFrase('2027-01-14', '2027-01-13')).toBe('amanhã')
  expect(prazoFrase('2027-01-13', '2027-01-13')).toBe('hoje')
  expect(prazoFrase('2027-01-15', '2027-01-13')).toBe('15 jan')
  expect(dataCurta('2027-01-06', '2027-01-13')).toBe('6 jan')
  expect(dataCurta('2028-01-06', '2027-01-13')).toBe('6 jan 2028')
})
