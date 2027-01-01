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

export type PublicacaoIg = {
  id: string
  titulo: string
  formato: Formato
  publicadaEm: string
  visualizacoes: number
  /** API: veio da Meta e não se apaga (voltaria na próxima atualização) */
  apagavel?: boolean
}

export type SituacaoConexao = 'NAO_CONFIGURADA' | 'DESCONECTADA' | 'ESCOLHER' | 'CONECTADA' | 'VENCIDA'

export type ConexaoIg = {
  situacao: SituacaoConexao
  /** @usuario, só com conta ligada */
  conta: string | null
  /** ISO em UTC */
  atualizadaEm: string | null
  ultimoErro: string | null
  contas: { id: string; nome: string }[]
  /** Variáveis do ambiente que faltam (só em NAO_CONFIGURADA) */
  faltando?: string[]
}

export type CenaIg = { quando: string; texto: string }

export type RoteiroIg = {
  id: string
  titulo: string
  formato: string
  cenas: CenaIg[]
  tarefaId: string | null
  /** AGENTE: veio do agente de Instagram e ela aprovou */
  fonte?: 'MANUAL' | 'API' | 'AGENTE'
}

export type IdeiaIg = { n: number; titulo: string; formato: string; motivo: string; cenas: CenaIg[] }

export type SugestaoIg = {
  id: string
  estado: 'ANDANDO' | 'PRONTO' | 'DEVOLVIDO' | 'FALHOU' | 'PARADO'
  passo: string | null
  erro: string | null
  rodada: number
  assunto: string | null
  /** O programa do Estúdio está ligado neste computador */
  ligado: boolean
  ideias: IdeiaIg[] | null
}

export type DadosInstagram = {
  semanas: SemanaIg[]
  conta: ContaIg
  publicacoes: PublicacaoIg[]
  roteiros: RoteiroIg[]
  /** A conta do Instagram ligada; ausente só em respostas antigas */
  conexao?: ConexaoIg
  /** Pedido ao agente que ainda não foi aprovado */
  sugestao?: SugestaoIg | null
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

// Texto do estado do pedido ao agente, para o painel "Roteiros sugeridos"
export function textoDoPedido(s: SugestaoIg): string {
  if (s.estado === 'FALHOU') return 'O agente não conseguiu terminar.'
  if (s.estado === 'PARADO') return 'Você parou este pedido.'
  if (s.estado === 'PRONTO') return 'Três ideias esperando você.'
  if (!s.ligado) return 'O programa do Estúdio não está ligado neste computador. O pedido espera.'
  return s.estado === 'DEVOLVIDO' ? 'O agente está refazendo com o seu comentário.' : 'O agente está pensando.'
}

// "Sugerir roteiros" só vale sem pedido aberto; depois de falhar, vira "Pedir de novo"
export function botaoDePedir(s: SugestaoIg | null): { rotulo: string; motivo: string | null } {
  if (s === null) return { rotulo: 'Sugerir roteiros', motivo: null }
  if (s.estado === 'FALHOU' || s.estado === 'PARADO') return { rotulo: 'Pedir de novo', motivo: null }
  return {
    rotulo: 'Sugerir roteiros',
    motivo: s.estado === 'PRONTO' ? 'Aprove ou devolva as ideias abaixo antes de pedir outras.' : 'Já há um pedido em andamento.',
  }
}

// Só os números marcados que ainda existem nas ideias, em ordem
export function marcadasValidas(marcadas: number[], ideias: IdeiaIg[]): number[] {
  const existentes = new Set(ideias.map((i) => i.n))
  return [...new Set(marcadas)].filter((n) => existentes.has(n)).sort((a, b) => a - b)
}

// "30 dez, 14:05" na hora de São Paulo, a partir do instante em UTC
export function dataHoraCurta(iso: string): string {
  const p = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso))
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? ''
  return `${Number(v('day'))} ${MESES[Number(v('month')) - 1]}, ${v('hour')}:${v('minute')}`
}

export function textoAtualizado(c: ConexaoIg): string {
  if (c.situacao === 'VENCIDA') return 'Conexão vencida. Conecte de novo'
  if (c.atualizadaEm === null) return 'Ainda não atualizou'
  return `Atualizado em ${dataHoraCurta(c.atualizadaEm)}`
}

// Quando a última busca falhou, a tela mantém os números e diz até quando eles valem
export function textoErroDeAtualizacao(c: ConexaoIg): string | null {
  if (c.situacao !== 'CONECTADA' || c.ultimoErro === null) return null
  return c.atualizadaEm === null
    ? c.ultimoErro
    : `${c.ultimoErro}. Última atualização boa: ${dataHoraCurta(c.atualizadaEm)}`
}

const VARIAVEIS: Record<string, string> = {
  META_APP_ID: 'o número do aplicativo na Meta (META_APP_ID)',
  META_APP_SECRET: 'o segredo do aplicativo na Meta (META_APP_SECRET)',
  INSTAGRAM_TOKEN_CHAVE: 'a chave que protege o token (INSTAGRAM_TOKEN_CHAVE)',
}

export function textoDoQueFalta(faltando: string[]): string[] {
  return faltando.map((f) => VARIAVEIS[f] ?? f)
}

export const MOTIVOS_DE_ERRO: Record<string, string> = {
  state: 'Não foi possível conectar. Tente de novo',
  recusado: 'A Meta não aceitou o login. Tente de novo',
  sem_conta: 'Esta conta não tem perfil profissional ligado a uma Página do Facebook',
  meta: 'A Meta não respondeu. Tente de novo daqui a pouco',
  config: 'Falta configurar a Meta. Veja o guia',
}

export function textoDoMotivo(motivo: string | null): string {
  return (motivo && MOTIVOS_DE_ERRO[motivo]) || MOTIVOS_DE_ERRO.state
}
