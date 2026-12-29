import { expect, test } from '@playwright/test'
import {
  diasVisiveis,
  horarioSolto,
  horasDaGrade,
  ROTULO_TIPO,
  rotuloDiaMinusculo,
  textoDoOrcamento,
  textoDoPrazo,
  tituloDaSemana,
  type Compromisso,
} from '../src/paginas/semana'

const comp = (inicio: string, fim: string): Compromisso => ({
  id: 'a',
  titulo: 'x',
  tipo: 'REUNIAO',
  dia: '2027-01-11',
  inicio,
  fim,
  projeto: null,
})

test.describe('regras da semana (unidade)', () => {
  test('C1: título vai da segunda à sexta, com mês e ano quando a semana cruza', () => {
    expect(tituloDaSemana('2027-01-11')).toBe('11 a 15 de janeiro')
    expect(tituloDaSemana('2027-03-29')).toBe('29 de março a 2 de abril')
    expect(tituloDaSemana('2026-12-28')).toBe('28 de dezembro de 2026 a 1 de janeiro de 2027')
  })

  test('C2: fim de semana só aparece com algo', () => {
    const segunda = '2027-01-11'
    expect(diasVisiveis(segunda, [], [], [])).toEqual(['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15'])
    expect(diasVisiveis(segunda, [{ dia: '2027-01-16' }], [], [])).toHaveLength(6)
    expect(diasVisiveis(segunda, [], [{ dia: '2027-01-17' }], [])).toEqual([
      '2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-17',
    ])
    expect(diasVisiveis(segunda, [], [], [{ dia: '2027-01-16' }])).toHaveLength(6)
  })

  test('C3: grade das 8 às 17, estendida só pelo necessário; textos de prazo', () => {
    expect(horasDaGrade([])).toEqual([8, 9, 10, 11, 12, 13, 14, 15, 16, 17])
    expect(horasDaGrade([comp('06:30', '07:00')])[0]).toBe(6)
    expect(horasDaGrade([comp('17:00', '19:30')]).at(-1)).toBe(19)
    expect(textoDoPrazo({ projetoId: 'p', projetoNome: 'Casa Jatobá', etapa: 'ANTEPROJETO', dia: '2027-01-15' })).toBe(
      'Anteprojeto, Casa Jatobá',
    )
    expect(textoDoOrcamento({ solicitante: 'Lia Fontes' })).toBe('Orçamento de Lia Fontes')
    expect(rotuloDiaMinusculo('2027-01-13')).toBe('quarta')
  })

  test('horário solto: de 15 em 15, mantém a duração, ignora tremor e não sai da grade', () => {
    const horas = horasDaGrade([])
    const c = { inicio: '10:00', fim: '11:30' }
    expect(horarioSolto(c, 250, horas)).toEqual({ inicio: '12:15', fim: '13:45' })
    expect(horarioSolto({ inicio: '10:10', fim: '11:00' }, 135, horas)).toEqual({ inicio: '10:10', fim: '11:00' })
    expect(horarioSolto(c, -40, horas)).toEqual({ inicio: '08:00', fim: '09:30' })
    expect(horarioSolto(c, 590, horas)).toEqual({ inicio: '16:30', fim: '18:00' })
    const ateMeiaNoite = Array.from({ length: 16 }, (_, i) => 8 + i)
    expect(horarioSolto(c, 950, ateMeiaNoite)).toEqual({ inicio: '22:15', fim: '23:45' })
  })

  test('C4: o tipo VISITA aparece como Obra', () => {
    expect(ROTULO_TIPO.VISITA).toBe('Obra')
    expect(ROTULO_TIPO.REUNIAO).toBe('Reunião')
  })
})
