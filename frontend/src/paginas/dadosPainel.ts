import { diaCurto, emAtraso, MESES, reais, resumo, totaisDoMes, type Conta } from './dinheiro'
import { atrasada, nomeDoDia, type Tarefa } from './dadosTarefas'
import { chegouHa, diasEntre, type Aviso, type Cotacao } from './pedidos'
import type { Trabalho } from './dadosEstudio'
import { area, type Projeto } from './etapas'

export const LIMITE_ITENS = 8
export const LIMITE_PROJETOS = 5

export type TipoItem = 'ORCAMENTO_ATRASADO' | 'CONTA_VENCIDA' | 'ORCAMENTO_A_VENCER' | 'TAREFA_ATRASADA' | 'NOVA_SOLICITACAO' | 'AGENTE_TERMINOU'

export type Item = {
  chave: string
  tipo: TipoItem
  titulo: string
  situacao: string
  urgente: boolean
  detalhe: string
  acao: string
  link: string
}

export type Fontes = {
  avisos?: Aviso[]
  contas?: Conta[]
  tarefas?: Tarefa[]
  cotacoes?: Cotacao[]
  trabalhos?: Trabalho[]
}

const ORDEM_AVISO: Aviso['tipo'][] = ['ORCAMENTO_ATRASADO', 'ORCAMENTO_A_VENCER', 'NOVA_SOLICITACAO']

function quandoVence(dia: string, hoje: string): string {
  const n = diasEntre(hoje, dia)
  if (n <= 0) return 'Vence hoje'
  if (n === 1) return 'Vence amanhã'
  return `Vence em ${diaCurto(dia)}`
}

function itemDeAviso(a: Aviso, hoje: string, cotacoes: Cotacao[] | undefined): Item {
  const c = cotacoes?.find((x) => x.id === a.cotacaoId)
  const detalhe = c ? [c.titulo, c.areaM2 === null ? null : area(c.areaM2)].filter(Boolean).join(', ') : ''
  const base = { chave: `${a.tipo}-${a.cotacaoId}`, tipo: a.tipo, detalhe, link: `/cotacoes/${a.cotacaoId}` }
  if (a.tipo === 'ORCAMENTO_ATRASADO') {
    return {
      ...base,
      titulo: `Orçamento de ${a.solicitante} atrasado`,
      situacao: `Venceu em ${diaCurto(a.dia ?? a.quando)}`,
      urgente: true,
      acao: 'Montar orçamento',
    }
  }
  if (a.tipo === 'ORCAMENTO_A_VENCER') {
    const dia = a.dia ?? a.quando
    return {
      ...base,
      titulo: `Enviar orçamento para ${a.solicitante}`,
      situacao: quandoVence(dia, hoje),
      urgente: true,
      acao: 'Montar orçamento',
    }
  }
  const chegada = chegouHa(c ?? ({ criadoEm: a.quando } as Cotacao))
  return {
    ...base,
    titulo: `${a.solicitante} pediu uma cotação`,
    situacao: chegada,
    urgente: false,
    acao: 'Ver pedido',
  }
}

// Sem "De quem" nem projeto, o nome da conta é a própria descrição.
function temNome(c: Conta): boolean {
  return !!c.contraparte || !!c.projeto
}

// Itens de "Precisa de você", já ordenados e sem pedido repetido. `hoje` vem de fora.
export function itensPrecisaDeVoce(f: Fontes, hoje: string): Item[] {
  const saida: Item[] = []

  const vistos = new Set<string>()
  const avisos = [...(f.avisos ?? [])].sort(
    (a, b) =>
      ORDEM_AVISO.indexOf(a.tipo) - ORDEM_AVISO.indexOf(b.tipo) ||
      (a.tipo === 'NOVA_SOLICITACAO' ? b.quando.localeCompare(a.quando) : a.quando.localeCompare(b.quando)),
  )
  const doAviso: Record<Aviso['tipo'], Item[]> = { ORCAMENTO_ATRASADO: [], ORCAMENTO_A_VENCER: [], NOVA_SOLICITACAO: [] }
  for (const a of avisos) {
    if (vistos.has(a.cotacaoId)) continue
    vistos.add(a.cotacaoId)
    doAviso[a.tipo].push(itemDeAviso(a, hoje, f.cotacoes))
  }

  saida.push(...doAviso.ORCAMENTO_ATRASADO, ...doAviso.ORCAMENTO_A_VENCER)

  const vencidas = (f.contas ?? []).filter((c) => emAtraso(c, hoje)).sort((a, b) => a.vencimento.localeCompare(b.vencimento))
  for (const c of vencidas) {
    saida.push({
      chave: `CONTA-${c.id}`,
      tipo: 'CONTA_VENCIDA',
      titulo: c.tipo === 'RECEBER' ? `${temNome(c) ? 'Parcela de ' : ''}${c.nome} em atraso` : `${c.nome} a pagar em atraso`,
      situacao: `Venceu em ${diaCurto(c.vencimento)}`,
      urgente: true,
      detalhe: reais(c.valorCentavos),
      acao: 'Ver conta',
      link: `/financeiro?mes=${c.vencimento.slice(0, 7)}&aba=${c.tipo === 'RECEBER' ? 'receber' : 'pagar'}`,
    })
  }

  const atrasadas = (f.tarefas ?? []).filter((t) => atrasada(t, hoje)).sort((a, b) => (a.dia ?? '').localeCompare(b.dia ?? ''))
  for (const t of atrasadas) {
    saida.push({
      chave: `TAREFA-${t.id}`,
      tipo: 'TAREFA_ATRASADA',
      titulo: t.titulo,
      situacao: `Atrasada desde ${diaCurto(t.dia as string)}`,
      urgente: true,
      detalhe: t.projeto?.nome ?? '',
      acao: 'Ver tarefas',
      link: '/tarefas',
    })
  }

  saida.push(...doAviso.NOVA_SOLICITACAO)

  for (const t of (f.trabalhos ?? []).filter((x) => x.estado === 'PRONTO')) {
    saida.push({
      chave: `AGENTE-${t.id}`,
      tipo: 'AGENTE_TERMINOU',
      titulo: t.titulo,
      situacao: 'Agente terminou',
      urgente: false,
      detalhe: t.projeto?.nome ?? 'Escritório',
      acao: 'Conferir',
      link: `/estudio/${t.id}`,
    })
  }
  return saida
}

export function cortar<T>(itens: T[], mostrarTudo: boolean): T[] {
  return mostrarTudo ? itens : itens.slice(0, LIMITE_ITENS)
}

export type Indicadores = {
  projetos?: { total: number; emObra: number }
  orcamentos?: { aEnviar: number; novos: number }
  mesAtual?: string
  receber?: { noMes: number; emAtraso: number }
  saldoAtraso?: number
  saldo?: number
}

export function indicadores(f: { projetos?: Projeto[]; cotacoes?: Cotacao[]; contas?: Conta[] }, hoje: string): Indicadores {
  const r: Indicadores = {}
  if (f.projetos) r.projetos = { total: f.projetos.length, emObra: f.projetos.filter((p) => p.etapa === 'OBRA').length }
  if (f.cotacoes) {
    r.orcamentos = {
      aEnviar: f.cotacoes.filter((c) => c.situacao === 'A_ENVIAR').length,
      novos: f.cotacoes.filter((c) => c.situacao === 'NOVO').length,
    }
  }
  if (f.contas) {
    const t = totaisDoMes(f.contas, hoje.slice(0, 7))
    r.receber = { noMes: t.aReceber, emAtraso: resumo(f.contas, hoje).vencidasReceber[1] }
    r.saldo = t.saldo
    r.mesAtual = MESES[Number(hoje.slice(5, 7)) - 1]
    const mes = hoje.slice(0, 7)
    r.saldoAtraso = f.contas
      .filter((c) => c.tipo === 'RECEBER' && emAtraso(c, hoje) && c.vencimento.startsWith(mes))
      .reduce((soma, c) => soma + c.valorCentavos, 0)
  }
  return r
}

export function projetosEmAndamento(projetos: Projeto[]): Projeto[] {
  return [...projetos].sort((a, b) => (a.prazo ?? '9999-12-31').localeCompare(b.prazo ?? '9999-12-31')).slice(0, LIMITE_PROJETOS)
}

// "Quarta, 13 de janeiro"
export function tituloDoDia(hoje: string): string {
  const [, m, d] = hoje.split('-').map(Number)
  return `${nomeDoDia(hoje)}, ${d} de ${MESES[m - 1]}`
}
