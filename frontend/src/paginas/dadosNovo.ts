import type { Papel } from '../api'
import { centavosDe } from './dinheiro'
import { segundaDe } from './semana'

export type TipoNovo = 'TAREFA' | 'COMPROMISSO' | 'PEDIDO' | 'CONTA'
export type Repeticao = 'UNICA' | 'PARCELADA' | 'MENSAL'

export const ROTULO_NOVO: Record<TipoNovo, string> = {
  TAREFA: 'Tarefa',
  COMPROMISSO: 'Compromisso',
  PEDIDO: 'Pedido de cotação',
  CONTA: 'Conta a pagar ou receber',
}

export const TITULO_PEDIDO = 'Pedido registrado à mão'
export const DESCRICAO_PEDIDO = 'Complete os dados do pedido quando falar com a pessoa.'

export type Valores = {
  titulo: string
  dia: string
  hora: string
  tipoCompromisso: 'REUNIAO' | 'VISITA'
  local: string
  projetoId: string
  nome: string
  descricao: string
  contraparte: string
  tipoConta: 'RECEBER' | 'PAGAR'
  valor: string
  vencimento: string
  repeticao: Repeticao
  quantidade: string
}

export function opcoesDoPapel(papel: Papel): TipoNovo[] {
  return papel === 'TITULAR' ? ['TAREFA', 'COMPROMISSO', 'PEDIDO', 'CONTA'] : ['TAREFA', 'COMPROMISSO']
}

function dentroDe(caminho: string, base: string): boolean {
  return caminho === base || caminho.startsWith(`${base}/`)
}

// Opção já escolhida ao abrir o "Novo", pela tela em que a pessoa está.
export function opcaoPadrao(caminho: string, papel: Papel): TipoNovo {
  const tipo: TipoNovo = dentroDe(caminho, '/agenda')
    ? 'COMPROMISSO'
    : dentroDe(caminho, '/cotacoes')
      ? 'PEDIDO'
      : dentroDe(caminho, '/financeiro')
        ? 'CONTA'
        : 'TAREFA'
  return opcoesDoPapel(papel).includes(tipo) ? tipo : 'TAREFA'
}

// Projeto aberto (/projetos/:id), para já vir escolhido.
export function projetoDaRota(caminho: string): string {
  const m = /^\/projetos\/([^/]+)\/?$/.exec(caminho)
  return m ? decodeURIComponent(m[1]) : ''
}

export function valoresIniciais(hoje: string, projetoId: string): Valores {
  return {
    titulo: '',
    dia: hoje,
    hora: '09:00',
    tipoCompromisso: 'REUNIAO',
    local: '',
    projetoId,
    nome: '',
    descricao: '',
    contraparte: '',
    tipoConta: 'PAGAR',
    valor: '',
    vencimento: hoje,
    repeticao: 'UNICA',
    quantidade: '2',
  }
}

// Compromisso de "Novo" dura uma hora; passando da meia-noite, termina às 23:59.
export function fimDoCompromisso(inicio: string): string {
  const m = /^(\d{2}):(\d{2})$/.exec(inicio)
  if (!m) return ''
  const h = Number(m[1]) + 1
  return h > 23 ? '23:59' : `${String(h).padStart(2, '0')}:${m[2]}`
}

export function validar(tipo: TipoNovo, v: Valores): Record<string, string> {
  const e: Record<string, string> = {}
  if (tipo === 'TAREFA') {
    if (!v.titulo.trim()) e.titulo = 'Informe o título da tarefa (até 200 caracteres)'
  }
  if (tipo === 'COMPROMISSO') {
    if (!v.titulo.trim()) e.titulo = 'Informe com quem ou sobre o quê (até 120 caracteres)'
    if (!v.dia) e.dia = 'Informe o dia'
    if (!v.hora) e.hora = 'Informe a hora'
    if (v.local.trim().length > 120) e.local = 'O local pode ter até 120 caracteres'
  }
  if (tipo === 'PEDIDO') {
    if (!v.nome.trim()) e.nome = 'Informe o nome de quem pediu'
  }
  if (tipo === 'CONTA') {
    const centavos = centavosDe(v.valor)
    const n = /^\d+$/.test(v.quantidade.trim()) ? Number(v.quantidade) : 0
    const quem = v.tipoConta === 'RECEBER' ? 'de quem' : 'para quem'
    if (!v.contraparte.trim()) e.contraparte = `Informe ${quem} (até 120 caracteres)`
    else if (v.contraparte.trim().length > 120) e.contraparte = 'Informe até 120 caracteres'
    if (!v.descricao.trim()) e.descricao = 'Informe do que se trata (até 200 caracteres)'
    if (centavos === null) e.valor = 'Informe um valor entre R$ 0,01 e R$ 9.999.999,99'
    if (!v.vencimento) e.vencimento = 'Informe um vencimento válido'
    if (v.repeticao !== 'UNICA' && (n < 2 || n > 60)) e.quantidade = 'Informe de 2 a 60 meses'
    if (v.repeticao === 'PARCELADA' && centavos !== null && n >= 2 && centavos < n) {
      e.valor = 'O valor precisa dar ao menos 1 centavo por parcela'
    }
  }
  return e
}

export function envioDe(tipo: TipoNovo, v: Valores): { url: string; corpo: Record<string, unknown> } {
  if (tipo === 'TAREFA') {
    return { url: '/api/tarefas', corpo: { titulo: v.titulo, projetoId: v.projetoId || null, dia: v.dia || null } }
  }
  if (tipo === 'COMPROMISSO') {
    const corpo: Record<string, unknown> = {
      titulo: v.titulo,
      tipo: v.tipoCompromisso,
      dia: v.dia,
      inicio: v.hora,
      fim: fimDoCompromisso(v.hora),
      projetoId: v.projetoId || null,
    }
    if (v.local.trim()) corpo.local = v.local.trim()
    return { url: '/api/compromissos', corpo }
  }
  if (tipo === 'PEDIDO') {
    return {
      url: '/api/cotacoes',
      corpo: { solicitante: { nome: v.nome }, titulo: TITULO_PEDIDO, descricao: DESCRICAO_PEDIDO, canal: 'OUTRO' },
    }
  }
  const corpo: Record<string, unknown> = {
    tipo: v.tipoConta,
    descricao: v.descricao,
    contraparte: v.contraparte.trim(),
    valorCentavos: centavosDe(v.valor),
    vencimento: v.vencimento,
  }
  if (v.projetoId) corpo.projetoId = v.projetoId
  if (v.repeticao !== 'UNICA') corpo.repeticao = { modo: v.repeticao, quantidade: Number(v.quantidade) }
  return { url: '/api/contas', corpo }
}

// Nomes de campo do servidor -> nomes do formulário.
const CAMPO_DO_SERVIDOR: Record<string, string> = {
  solicitanteNome: 'nome',
  valorCentavos: 'valor',
  inicio: 'hora',
  fim: 'hora',
  projeto: 'projetoId',
}

export function errosDoServidor(campos: Record<string, string>): Record<string, string> {
  const r: Record<string, string> = {}
  for (const [k, msg] of Object.entries(campos)) r[CAMPO_DO_SERVIDOR[k] ?? k] = msg
  return r
}

// Tela do item criado; `criado` é a resposta do servidor (contas voltam em lista).
export function destinoDe(tipo: TipoNovo, criado: unknown): string {
  if (tipo === 'TAREFA') return '/tarefas'
  if (tipo === 'COMPROMISSO') return `/agenda?semana=${segundaDe((criado as { dia: string }).dia)}`
  if (tipo === 'PEDIDO') return `/cotacoes/${(criado as { id: string }).id}`
  const c = (criado as { tipo: string; vencimento: string }[])[0]
  return `/financeiro?mes=${c.vencimento.slice(0, 7)}&aba=${c.tipo === 'PAGAR' ? 'pagar' : 'receber'}`
}
