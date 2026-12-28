export type Formato = 'VIDEO' | 'CARROSSEL' | 'FOTO'

export type SemanaIg = {
  inicio: string
  fim: string
  visualizacoes: number | null
  seguidores: number | null
  interacoes: number | null
  visitasPerfil: number | null
}

export type ContaIg = {
  seguidores: number | null
  seguidoresDiferenca: number | null
  visualizacoes: number | null
  interacoes: number | null
  visitasPerfil: number | null
}

export type PublicacaoIg = { id: string; titulo: string; formato: Formato; publicadaEm: string; visualizacoes: number }

export type CenaIg = { quando: string; texto: string }

export type RoteiroIg = { id: string; titulo: string; formato: string; cenas: CenaIg[]; tarefaId: string | null }

export type DadosInstagram = {
  semanas: SemanaIg[]
  conta: ContaIg
  publicacoes: PublicacaoIg[]
  roteiros: RoteiroIg[]
  vazio: boolean
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

function partes(iso: string): [number, number] {
  const [, m, d] = iso.split('-').map(Number)
  return [d, m]
}

// "14 a 20 dez" ou, virando o mês, "28 dez a 3 jan"
export function rotuloSemana(inicio: string, fim: string): string {
  const [di, mi] = partes(inicio)
  const [df, mf] = partes(fim)
  if (mi === mf) return `${di} a ${df} ${MESES[mi - 1]}`
  return `${di} ${MESES[mi - 1]} a ${df} ${MESES[mf - 1]}`
}

// "6 jan"
export function dataCurta(iso: string): string {
  const [d, m] = partes(iso)
  return `${d} ${MESES[m - 1]}`
}

export function numeroBR(n: number | null): string {
  return n === null ? '-' : n.toLocaleString('pt-BR')
}

// Altura da barra em % da maior; semana sem número ou tudo zero fica vazia (R1)
export function alturaBarra(valor: number | null, maior: number): number {
  if (valor === null || maior <= 0) return 0
  return Math.round((valor / maior) * 1000) / 10
}

export function maiorValor(semanas: SemanaIg[]): number {
  return Math.max(0, ...semanas.map((s) => s.visualizacoes ?? 0))
}

export function textoDiferenca(dif: number | null): string {
  if (dif === null) return ''
  if (dif === 0) return 'igual à semana anterior'
  return `${numeroBR(Math.abs(dif))} a ${dif > 0 ? 'mais' : 'menos'}`
}

const FORMATOS: Record<Formato, string> = { VIDEO: 'Vídeo', CARROSSEL: 'Carrossel', FOTO: 'Foto' }

export function rotuloFormato(f: Formato): string {
  return FORMATOS[f]
}

// "Vídeo, 6 jan"
export function linhaPublicacao(p: PublicacaoIg): string {
  return `${rotuloFormato(p.formato)}, ${dataCurta(p.publicadaEm)}`
}

// Número digitado: vazio = não informado (null); inteiro de 0 a 999.999.999 ou 'invalido'
export function lerNumero(texto: string): number | null | 'invalido' {
  const t = texto.trim()
  if (t === '') return null
  const limpo = /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replaceAll('.', '') : t
  if (!/^\d+$/.test(limpo)) return 'invalido'
  const n = Number(limpo)
  return n > 999_999_999 ? 'invalido' : n
}
