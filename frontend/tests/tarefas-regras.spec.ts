import { expect, test } from '@playwright/test'
import { diaDestaque, diasUteis, grupoDe, opcoesDeDia, type Tarefa } from '../src/paginas/dadosTarefas'

const HOJE = '2027-01-13' // quarta
const t = (dia: string | null, concluida = false): Tarefa => ({
  id: 'x',
  titulo: 'x',
  dia,
  concluida,
  projeto: null,
})

test('grupos: atrasada em Hoje, concluída no grupo do dia', () => {
  expect(grupoDe(t('2027-01-06'), HOJE)).toBe('Hoje')
  expect(grupoDe(t('2027-01-13'), HOJE)).toBe('Hoje')
  expect(grupoDe(t('2027-01-15'), HOJE)).toBe('Resto da semana')
  expect(grupoDe(t('2027-01-17'), HOJE)).toBe('Resto da semana')
  expect(grupoDe(t('2027-01-18'), HOJE)).toBe('Mais adiante')
  expect(grupoDe(t(null), HOJE)).toBe('Sem dia')
  expect(grupoDe(t('2027-01-15', true), HOJE)).toBe('Resto da semana')
  expect(grupoDe(t('2027-01-05', true), HOJE)).toBe('Hoje')
  expect(grupoDe(t(null, true), HOJE)).toBe('Sem dia')
})

test('dia em destaque só para aberta atrasada', () => {
  expect(diaDestaque(t('2027-01-06'), HOJE)).toBe('Qua, 6 de janeiro')
  expect(diaDestaque(t('2027-01-13'), HOJE)).toBeNull()
  expect(diaDestaque(t('2027-01-15'), HOJE)).toBeNull()
  expect(diaDestaque(t(null), HOJE)).toBeNull()
  expect(diaDestaque(t('2027-01-06', true), HOJE)).toBeNull()
})

test('dias úteis e opções de dia', () => {
  expect(diasUteis('2027-01-11')).toEqual(['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15'])
  const o = opcoesDeDia(t('2027-01-06'), HOJE)
  expect(o).toContain('2027-01-13')
  expect(o).toContain('2027-01-06')
  expect(new Set(o).size).toBe(o.length)
  expect(opcoesDeDia(t(null), HOJE)).toHaveLength(5)
})
