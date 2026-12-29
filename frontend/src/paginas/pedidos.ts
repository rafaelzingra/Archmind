import { DESCRICAO_PEDIDO, TITULO_PEDIDO } from './dadosNovo'
import { dataBR, diaMes, hojeISO } from './etapas'

export type Canal = 'FORMULARIO' | 'WHATSAPP' | 'EMAIL' | 'INSTAGRAM' | 'TELEFONE' | 'INDICACAO' | 'OUTRO'
export type Situacao = 'NOVO' | 'A_ENVIAR' | 'AGUARDANDO' | 'ACEITO' | 'RECUSADO'

// Rótulos de canal e situação em português, num lugar só.
export const ROTULO_CANAL: Record<Canal, string> = {
  FORMULARIO: 'Formulário',
  WHATSAPP: 'WhatsApp',
  EMAIL: 'E-mail',
  INSTAGRAM: 'Instagram',
  TELEFONE: 'Telefone',
  INDICACAO: 'Indicação',
  OUTRO: 'Outro',
}
// Como o canal aparece no cabeçalho do pedido: "chegou hoje, às 7:40, pelo formulário"
export const POR_CANAL: Record<Canal, string> = {
  FORMULARIO: ', pelo formulário',
  WHATSAPP: ', pelo WhatsApp',
  EMAIL: ', por e-mail',
  INSTAGRAM: ', pelo Instagram',
  TELEFONE: ', por telefone',
  INDICACAO: ', por indicação',
  OUTRO: '',
}
export const CANAIS = Object.keys(ROTULO_CANAL) as Canal[]

export const ROTULO_SITUACAO: Record<Situacao, string> = {
  NOVO: 'Pedidos novos',
  A_ENVIAR: 'Orçamento a enviar',
  AGUARDANDO: 'Aguardando o cliente',
  ACEITO: 'Aceitos',
  RECUSADO: 'Recusados',
}
export const GRUPOS: Situacao[] = ['NOVO', 'A_ENVIAR', 'AGUARDANDO', 'ACEITO', 'RECUSADO']

export type Cotacao = {
  id: string
  titulo: string
  descricao: string | null
  solicitante: { nome: string; email: string | null; telefone: string | null }
  areaM2: number | null
  inicioDesejado: string | null
  contatoPreferido: string | null
  canal: Canal
  idExterno: string | null
  situacao: Situacao
  prazoOrcamento: string | null
  criadoEm: string
  enviadoEm: string | null
  aceitoEm: string | null
  projetoId: string | null
  valores: Valores
  totalCentavos: number | null
}

export type Aviso = {
  tipo: 'NOVA_SOLICITACAO' | 'ORCAMENTO_A_VENCER' | 'ORCAMENTO_ATRASADO'
  cotacaoId: string
  solicitante: string
  dia: string | null
  quando: string
}

export const MSG_MUDOU = 'Este pedido mudou. Atualize a tela'
export const INTERVALO_MS = 15000

const p2 = (n: number) => String(n).padStart(2, '0')

export function isoLocal(t: string): string {
  const d = new Date(t)
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
}

export function diasEntre(de: string, ate: string): number {
  const f = (s: string) => {
    const [a, m, d] = s.split('-').map(Number)
    return Date.UTC(a, m - 1, d)
  }
  return Math.round((f(ate) - f(de)) / 86400000)
}

export function amanhaISO(): string {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
}

export function plural(n: number, um: string, varios: string): string {
  return n === 1 ? um : varios
}

export function chegou(c: Cotacao): string {
  const n = diasEntre(isoLocal(c.criadoEm), hojeISO())
  if (n <= 0) return 'Chegou hoje'
  if (n === 1) return 'Chegou ontem'
  return `Chegou há ${n} dias`
}

export function semResposta(c: Cotacao): string {
  const n = c.enviadoEm ? Math.max(0, diasEntre(isoLocal(c.enviadoEm), hojeISO())) : 0
  return n === 0 ? 'Sem resposta desde hoje' : `Sem resposta há ${n} ${plural(n, 'dia', 'dias')}`
}

export function urgente(dia: string): boolean {
  return dia <= amanhaISO()
}

// Total do orçamento (soma dos quatro valores) e etapas, na ordem da tela.
export type EtapaValor = 'levantamento' | 'estudo' | 'anteprojeto' | 'executivo'
export const ETAPAS_VALOR: EtapaValor[] = ['levantamento', 'estudo', 'anteprojeto', 'executivo']
export const ROTULO_VALOR: Record<EtapaValor, string> = {
  levantamento: 'Levantamento e briefing',
  estudo: 'Estudo preliminar',
  anteprojeto: 'Anteprojeto',
  executivo: 'Projeto executivo',
}
export type Valores = Record<EtapaValor, number | null>

export const LIMITE_VALOR_CENTAVOS = 9_999_999_999

export function somaCentavos(v: Valores): number {
  return ETAPAS_VALOR.reduce((t, e) => t + (v[e] ?? 0), 0)
}

// Única conversão de reais (centavos inteiros -> "R$ 12.000,00"). Sempre com duas casas.
export function reais(centavos: number): string {
  const inteiro = Math.floor(centavos / 100)
  const resto = String(centavos % 100).padStart(2, '0')
  return `R$ ${String(inteiro).replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${resto}`
}

// Única conversão de reais digitados -> centavos inteiros, por texto (sem ponto flutuante).
// Vazio vale zero. null se inválido (letra, negativo, mais de 2 casas ou acima de R$ 99.999.999,99).
export function centavos(texto: string): number | null {
  const t = texto.replace(/^\s*R\$/i, '').trim()
  if (t === '') return 0
  const milhar = (s: string) => /^\d{1,3}(\.\d{3})+$/.test(s)
  let inteiro: string
  let decimal = ''
  if (t.includes(',')) {
    const partes = t.split(',')
    if (partes.length !== 2 || !/^\d{0,2}$/.test(partes[1])) return null
    inteiro = partes[0]
    decimal = partes[1]
    if (!/^\d+$/.test(inteiro) && !milhar(inteiro)) return null
  } else if (/^\d+\.\d{1,2}$/.test(t)) {
    ;[inteiro, decimal] = t.split('.')
  } else if (/^\d+$/.test(t) || milhar(t)) {
    inteiro = t
  } else return null
  inteiro = inteiro.replaceAll('.', '')
  if (inteiro.length > 10) return null
  const c = Number(inteiro) * 100 + Number(decimal.padEnd(2, '0'))
  return c <= LIMITE_VALOR_CENTAVOS ? c : null
}

// Próximo dia útil depois de `hoje` (AAAA-MM-DD): pula sábado e domingo.
export function proximoDiaUtil(hoje: string): string {
  const [a, m, d] = hoje.split('-').map(Number)
  const dia = new Date(Date.UTC(a, m - 1, d))
  do dia.setUTCDate(dia.getUTCDate() + 1)
  while (dia.getUTCDay() === 0 || dia.getUTCDay() === 6)
  return dia.toISOString().slice(0, 10)
}

// "Chegou há 2 horas" (no mesmo dia) ou a frase por dia de `chegou`.
export function chegouHa(c: Cotacao, agora: Date = new Date()): string {
  const min = Math.floor((agora.getTime() - new Date(c.criadoEm).getTime()) / 60000)
  if (min >= 0 && min < 1) return 'Chegou agora'
  if (min >= 1 && min < 60) return `Chegou há ${min} ${plural(min, 'minuto', 'minutos')}`
  if (min >= 60 && min < 24 * 60 && isoLocal(c.criadoEm) === isoDe(agora)) {
    const h = Math.floor(min / 60)
    return `Chegou há ${h} ${plural(h, 'hora', 'horas')}`
  }
  return chegou(c)
}

function isoDe(d: Date): string {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
}

// "amanhã", "hoje" ou "10 jan" para o prazo do orçamento.
export function prazoFrase(dia: string, hoje: string = hojeISO()): string {
  const n = diasEntre(hoje, dia)
  if (n === 0) return 'hoje'
  if (n === 1) return 'amanhã'
  return dataCurta(dia, hoje)
}

// "6 jan" no ano de hoje e "6 jan 2027" nos outros.
export function dataCurta(iso: string, hoje: string = hojeISO()): string {
  return iso.slice(0, 4) === hoje.slice(0, 4) ? diaMes(iso) : dataBR(iso)
}

export const A_DEFINIR = 'A definir'

// Assunto e mensagem de um pedido registrado à mão ainda são o texto reservado (K3).
export function assuntoDe(c: Cotacao): string {
  return c.titulo === TITULO_PEDIDO ? A_DEFINIR : c.titulo
}
export function mensagemDe(c: Cotacao): string {
  return !c.descricao || c.descricao === DESCRICAO_PEDIDO ? A_DEFINIR : c.descricao
}
