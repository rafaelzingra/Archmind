import { hojeISO } from './etapas'

export type Tarefa = {
  id: string
  titulo: string
  dia: string | null
  concluida: boolean
  projeto: { id: string; nome: string } | null
}

// Datas ISO "AAAA-MM-DD" tratadas como calendário puro, sem passar por UTC.
function partes(iso: string): [number, number, number] {
  const [a, m, d] = iso.split('-').map(Number)
  return [a, m, d]
}

export function somarDias(iso: string, n: number): string {
  const [a, m, d] = partes(iso)
  const dt = new Date(a, m - 1, d + n)
  const p = (x: number) => String(x).padStart(2, '0')
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`
}

export function segundaDe(iso: string): string {
  const [a, m, d] = partes(iso)
  const dow = new Date(a, m - 1, d).getDay() // 0 = domingo
  return somarDias(iso, -((dow + 6) % 7))
}

export function semanaValida(s: string | null): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const [a, m, d] = partes(s)
  const dt = new Date(a, m - 1, d)
  return dt.getFullYear() === a && dt.getMonth() === m - 1 && dt.getDate() === d
}

const SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

export function nomeDoDia(iso: string): string {
  const [a, m, d] = partes(iso)
  return SEMANA[new Date(a, m - 1, d).getDay()]
}

export function diaCurto(iso: string): string {
  return `${nomeDoDia(iso)}, ${partes(iso)[2]}`
}

export const GRUPOS = ['Hoje', 'Resto da semana', 'Sem dia', 'Mais adiante'] as const
export type Grupo = (typeof GRUPOS)[number]

// O grupo vem só do dia: concluída fica onde está e atrasada entra em "Hoje".
export function grupoDe(t: Tarefa, hoje = hojeISO()): Grupo {
  if (!t.dia) return 'Sem dia'
  if (t.dia <= hoje) return 'Hoje'
  if (t.dia <= somarDias(segundaDe(hoje), 6)) return 'Resto da semana'
  return 'Mais adiante'
}

const ABREV = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

// "Qua, 6 de janeiro"
export function diaExtenso(iso: string): string {
  const [a, m, d] = partes(iso)
  return `${ABREV[new Date(a, m - 1, d).getDay()]}, ${d} de ${MESES[m - 1]}`
}

// Só para tarefa aberta atrasada (R1).
export function diaDestaque(t: Tarefa, hoje = hojeISO()): string | null {
  if (t.concluida || !t.dia || t.dia >= hoje) return null
  return diaExtenso(t.dia)
}

// Segunda a sexta da semana que começa em `semana`.
export function diasUteis(semana: string): string[] {
  return Array.from({ length: 5 }, (_, i) => somarDias(semana, i))
}

// Dias da escolha da janela (R5): hoje, dias úteis da semana corrente e da semana da tarefa, sem repetir.
export function opcoesDeDia(t: Tarefa, hoje = hojeISO()): string[] {
  const todos = [hoje, ...diasUteis(segundaDe(hoje))]
  if (t.dia) todos.push(...diasUteis(segundaDe(t.dia)), t.dia)
  return [...new Set(todos)].sort()
}

export function atrasada(t: Tarefa, hoje = hojeISO()): boolean {
  return !t.concluida && t.dia !== null && t.dia < hoje
}

export function rotuloAbertas(n: number): string {
  return n === 1 ? '1 tarefa aberta' : `${n} tarefas abertas`
}

// Mesma ordem do servidor: dia ascendente, sem dia por último; empates mantêm a posição atual.
export function ordenar(ts: Tarefa[]): Tarefa[] {
  return [...ts].sort((a, b) => (a.dia ?? '9999-99-99').localeCompare(b.dia ?? '9999-99-99'))
}
