import { expect, test } from '@playwright/test'
import {
  alturaBarra,
  dataCurta,
  lerNumero,
  linhaPublicacao,
  maiorValor,
  rotuloFormato,
  rotuloSemana,
  textoDiferenca,
  type SemanaIg,
} from '../src/paginas/dadosInstagram'

test('rótulo da semana, no mesmo mês e virando o mês', () => {
  expect(rotuloSemana('2026-12-14', '2026-12-20')).toBe('14 a 20 dez')
  expect(rotuloSemana('2026-12-28', '2027-01-03')).toBe('28 dez a 3 jan')
})

test('altura da barra é proporcional à maior; sem número, vazia', () => {
  expect(alturaBarra(50, 100)).toBe(50)
  expect(alturaBarra(100, 100)).toBe(100)
  expect(alturaBarra(null, 100)).toBe(0)
  expect(alturaBarra(0, 0)).toBe(0)
  const s = (v: number | null): SemanaIg => ({
    inicio: '', fim: '', visualizacoes: v, seguidores: null, interacoes: null, visitasPerfil: null,
  })
  expect(maiorValor([s(null), s(30), s(80), s(null)])).toBe(80)
  expect(maiorValor([s(null)])).toBe(0)
})

test('texto da diferença de seguidores', () => {
  expect(textoDiferenca(120)).toBe('120 a mais')
  expect(textoDiferenca(-1200)).toBe('1.200 a menos')
  expect(textoDiferenca(0)).toBe('igual à semana anterior')
  expect(textoDiferenca(null)).toBe('')
})

test('rótulos de formato e de data', () => {
  expect(rotuloFormato('VIDEO')).toBe('Vídeo')
  expect(rotuloFormato('CARROSSEL')).toBe('Carrossel')
  expect(rotuloFormato('FOTO')).toBe('Foto')
  expect(dataCurta('2027-01-06')).toBe('6 jan')
  expect(linhaPublicacao({ id: '1', titulo: 'x', formato: 'VIDEO', publicadaEm: '2027-01-06', visualizacoes: 1 })).toBe(
    'Vídeo, 6 jan',
  )
})

test('número digitado: vazio é não informado, decimal e negativo são inválidos', () => {
  expect(lerNumero('')).toBeNull()
  expect(lerNumero(' 1200 ')).toBe(1200)
  expect(lerNumero('1.200')).toBe(1200)
  expect(lerNumero('0')).toBe(0)
  expect(lerNumero('-1')).toBe('invalido')
  expect(lerNumero('1,5')).toBe('invalido')
  expect(lerNumero('abc')).toBe('invalido')
  expect(lerNumero('1000000000')).toBe('invalido')
  expect(lerNumero('999999999')).toBe(999999999)
})
