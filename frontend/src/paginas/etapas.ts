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

export function etapaAnterior(e: Etapa): Etapa | null {
  const i = ETAPAS.indexOf(e)
  return i > 0 ? ETAPAS[i - 1] : null
}

export type Cliente = {
  id: string
  nome: string
  email: string | null
  telefone: string | null
  arquivadoEm?: string | null
  projetosAtivos?: number
}

export type Projeto = {
  id: string
  nome: string
  prazo: string | null
  areaM2: number | null
  etapa: Etapa
  cliente: Cliente
  tipo: string | null
  local: string | null
  marcoRotulo: string
  arquivadoEm?: string | null
  planta: { arquivoId: string; versao: number; nome: string } | null
}

export type SituacaoEtapa = 'Concluída' | 'Em andamento' | 'A fazer'

export function situacaoEtapa(etapa: Etapa, atual: Etapa): SituacaoEtapa {
  const i = ETAPAS.indexOf(etapa)
  const a = ETAPAS.indexOf(atual)
  return i < a ? 'Concluída' : i === a ? 'Em andamento' : 'A fazer'
}

// "2027-01-29" -> "29 jan"
export function diaMes(iso: string): string {
  const [, m, d] = iso.split('-').map(Number)
  return `${d} ${MESES[m - 1]}`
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
  return p.prazo !== null && p.etapa !== 'OBRA' && p.prazo < hojeISO()
}

export function area(m2: number | null): string {
  if (m2 === null) return 'Área a definir'
  return `${m2.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} m²`
}

export const TIPOS_SUGERIDOS = ['Residência', 'Comercial', 'Interiores', 'Reforma']

export const SEM_PRAZO = 'Sem prazo definido'

// "Entrega 29 jan" ou "Sem prazo definido"
export function marcoTexto(p: Projeto): string {
  return p.prazo === null ? SEM_PRAZO : `${p.marcoRotulo} ${diaMes(p.prazo)}`
}
