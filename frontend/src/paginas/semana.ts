import { ROTULO_ETAPA, type Etapa } from './etapas'

export type Tipo = 'REUNIAO' | 'VISITA'

// Rótulos de tipo em português, num lugar só.
export const ROTULO_TIPO: Record<Tipo, string> = {
  REUNIAO: 'Reunião',
  VISITA: 'Obra',
}
export const TIPOS: Tipo[] = ['REUNIAO', 'VISITA']

export type Compromisso = {
  id: string
  titulo: string
  tipo: Tipo
  dia: string
  inicio: string
  fim: string
  local?: string | null
  projeto: { id: string; nome: string } | null
}

export type Prazo = {
  projetoId: string
  projetoNome: string
  etapa: string
  dia: string
}

const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

const p2 = (n: number) => String(n).padStart(2, '0')

function paraData(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d))
}

function paraISO(d: Date): string {
  return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`
}

export function dataValida(iso: string | null): iso is string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  return paraISO(paraData(iso)) === iso
}

export function somarDias(iso: string, n: number): string {
  const d = paraData(iso)
  d.setUTCDate(d.getUTCDate() + n)
  return paraISO(d)
}

// Segunda-feira da semana que contém o dia
export function segundaDe(iso: string): string {
  const dow = (paraData(iso).getUTCDay() + 6) % 7
  return somarDias(iso, -dow)
}

export function diasDaSemana(segunda: string): string[] {
  return Array.from({ length: 7 }, (_, i) => somarDias(segunda, i))
}

// Segunda a sexta, mais sábado e domingo só quando têm algo.
export function diasVisiveis(
  segunda: string,
  compromissos: { dia: string }[],
  prazos: { dia: string }[],
  orcamentos: { dia: string }[],
): string[] {
  const temAlgo = (dia: string) => [...compromissos, ...prazos, ...orcamentos].some((x) => x.dia === dia)
  return diasDaSemana(segunda).filter((dia, i) => i < 5 || temAlgo(dia))
}

export function nomeDoDia(iso: string): string {
  return `${DIAS[(paraData(iso).getUTCDay() + 6) % 7]}, ${paraData(iso).getUTCDate()}`
}

export function tituloDaSemana(segunda: string): string {
  const a = paraData(segunda)
  const b = paraData(somarDias(segunda, 4)) // título vai da segunda à sexta
  if (a.getUTCFullYear() !== b.getUTCFullYear())
    return `${a.getUTCDate()} de ${MESES[a.getUTCMonth()]} de ${a.getUTCFullYear()} a ${b.getUTCDate()} de ${MESES[b.getUTCMonth()]} de ${b.getUTCFullYear()}`
  if (a.getUTCMonth() !== b.getUTCMonth())
    return `${a.getUTCDate()} de ${MESES[a.getUTCMonth()]} a ${b.getUTCDate()} de ${MESES[b.getUTCMonth()]}`
  return `${a.getUTCDate()} a ${b.getUTCDate()} de ${MESES[b.getUTCMonth()]}`
}

// "Anteprojeto, Casa Alfa", depois de "Prazo" (R2)
export function textoDoPrazo(p: Prazo): string {
  const etapa = ROTULO_ETAPA[p.etapa as Etapa] ?? p.etapa
  return `${etapa}, ${p.projetoNome}`
}

export function textoDoOrcamento(o: { solicitante: string }): string {
  return `Orçamento de ${o.solicitante}`
}

// "quarta" em "<título> agora é quarta"
export function rotuloDiaMinusculo(iso: string): string {
  return DIAS[(paraData(iso).getUTCDay() + 6) % 7].toLowerCase()
}

const minutos = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

const hhmm = (min: number) => `${p2(Math.floor(min / 60))}:${p2(min % 60)}`

const PASSO = 15 // minutos
const FIM_DO_DIA = 23 * 60 + 59

// Horário de um compromisso solto com o topo em `topo` minutos a partir da primeira hora da grade.
// Vai de 15 em 15 minutos, mantém a duração e não sai da grade. Tremor pequeno não muda o horário.
export function horarioSolto(c: { inicio: string; fim: string }, topo: number, horas: number[]): { inicio: string; fim: string } {
  const inicio = minutos(c.inicio)
  const duracao = minutos(c.fim) - inicio
  const primeiro = horas[0] * 60
  const pedido = primeiro + topo
  if (Math.abs(pedido - inicio) <= PASSO / 2) return { inicio: c.inicio, fim: c.fim }
  const limite = Math.min((horas[horas.length - 1] + 1) * 60, FIM_DO_DIA)
  const ultimo = Math.floor((limite - duracao) / PASSO) * PASSO
  const novo = Math.max(primeiro, Math.min(ultimo, Math.round(pedido / PASSO) * PASSO))
  return { inicio: hhmm(novo), fim: hhmm(novo + duracao) }
}

// Posição, em minutos, de um horário na grade (para a prévia ao arrastar)
export function naGrade(h: { inicio: string; fim: string }, primeiraHora: number): { topo: number; altura: number } {
  const inicio = minutos(h.inicio)
  return { topo: inicio - primeiraHora * 60, altura: Math.max(minutos(h.fim) - inicio, ALTURA_MINIMA) }
}

// Horas mostradas na grade: das 8 às 18, mais o que algum compromisso pedir.
export function horasDaGrade(compromissos: Compromisso[]): number[] {
  const de = Math.min(8, ...compromissos.map((c) => Math.floor(minutos(c.inicio) / 60)))
  const ate = Math.max(18, ...compromissos.map((c) => Math.ceil(minutos(c.fim) / 60)))
  return Array.from({ length: ate - de }, (_, i) => de + i)
}

export type NaGrade = { compromisso: Compromisso; topo: number; altura: number; faixa: number; faixas: number }

const ALTURA_MINIMA = 30 // minutos: abaixo disso o título não cabe

// Posição de cada compromisso do dia, em minutos a partir da primeira hora da grade.
// Compromissos que se cruzam dividem a largura da coluna em faixas.
export function posicionar(doDia: Compromisso[], primeiraHora: number): NaGrade[] {
  const saida: NaGrade[] = []
  let grupo: NaGrade[] = []
  let fimDoGrupo = 0
  let fins: number[] = []
  const fechar = () => {
    grupo.forEach((g) => (g.faixas = fins.length))
    grupo = []
    fins = []
  }
  for (const compromisso of doDia) {
    const inicio = minutos(compromisso.inicio)
    const altura = Math.max(minutos(compromisso.fim) - inicio, ALTURA_MINIMA)
    if (inicio >= fimDoGrupo) fechar()
    let faixa = fins.findIndex((fim) => fim <= inicio)
    if (faixa < 0) faixa = fins.length
    fins[faixa] = inicio + altura
    fimDoGrupo = Math.max(...fins)
    const g = { compromisso, topo: inicio - primeiraHora * 60, altura, faixa, faixas: 1 }
    grupo.push(g)
    saida.push(g)
  }
  fechar()
  return saida
}

export type Orcamento = {
  cotacaoId: string
  solicitante: string
  dia: string
}
