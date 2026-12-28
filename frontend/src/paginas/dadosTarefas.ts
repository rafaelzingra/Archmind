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

export const GRUPOS = ['Atrasadas', 'Hoje', 'Resto da semana', 'Mais adiante', 'Sem dia', 'Concluídas'] as const
export type Grupo = (typeof GRUPOS)[number]

export function grupoDe(t: Tarefa, hoje = hojeISO()): Grupo {
  if (t.concluida) return 'Concluídas'
  if (!t.dia) return 'Sem dia'
  if (t.dia < hoje) return 'Atrasadas'
  if (t.dia === hoje) return 'Hoje'
  if (t.dia <= somarDias(segundaDe(hoje), 6)) return 'Resto da semana'
  return 'Mais adiante'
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
