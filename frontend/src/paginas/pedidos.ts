import { hojeISO } from './etapas'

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
