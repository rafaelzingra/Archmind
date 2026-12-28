export type Etapa = 'BRIEFING' | 'ESTUDO_PRELIMINAR' | 'ANTEPROJETO' | 'EXECUTIVO' | 'OBRA'

// Ordem das etapas e rótulos em português, num lugar só.
export const ETAPAS: Etapa[] = ['BRIEFING', 'ESTUDO_PRELIMINAR', 'ANTEPROJETO', 'EXECUTIVO', 'OBRA']

export const ROTULO_ETAPA: Record<Etapa, string> = {
  BRIEFING: 'Briefing',
  ESTUDO_PRELIMINAR: 'Estudo preliminar',
  ANTEPROJETO: 'Anteprojeto',
  EXECUTIVO: 'Executivo',
  OBRA: 'Obra',
}

export function proximaEtapa(e: Etapa): Etapa | null {
  const i = ETAPAS.indexOf(e)
  return i >= 0 && i + 1 < ETAPAS.length ? ETAPAS[i + 1] : null
}

export type Cliente = { id: string; nome: string; email: string | null; telefone: string | null }

export type Projeto = {
  id: string
  nome: string
  prazo: string
  areaM2: number
  etapa: Etapa
  cliente: Cliente
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

// "2027-03-10" -> "10 mar 2027" (sem passar por fuso)
export function dataBR(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  return `${d} ${MESES[m - 1]} ${a}`
}

export function hojeISO(): string {
  const h = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${h.getFullYear()}-${p(h.getMonth() + 1)}-${p(h.getDate())}`
}

export function vencido(p: Projeto): boolean {
  return p.etapa !== 'OBRA' && p.prazo < hojeISO()
}

export function area(m2: number): string {
  return `${m2.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} m²`
}
