import { useCallback, useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router'
import { chamar } from '../api'
import type { Etapa } from './etapas'

export type EstadoTrabalho = 'ANDANDO' | 'PRONTO' | 'APROVADO' | 'DEVOLVIDO' | 'FALHOU' | 'PARADO'
export type Trabalho = {
  id: string
  agente: string
  titulo: string
  estado: EstadoTrabalho
  passo: string | null
  erro: string | null
  temResultado: boolean
  /** Nulo no trabalho do escritório (agente de Instagram) */
  projeto: { id: string; nome: string } | null
}
export type Sugestao = { projetoId: string; projeto: string; etapa: Etapa }
export type DadosEstudio = { trabalhos: Trabalho[]; sugestoes: Record<string, Sugestao>; ligado: boolean }

export type Achado = {
  n: number
  titulo: string
  texto: string
  pagina: number
  x: number
  y: number
  arquivo: { id: string; numero: number; nome: string } | null
}
export type Volume = {
  nome: string
  x: number
  y: number
  z: number
  largura: number
  profundidade: number
  altura: number
  cor: string
}
export type Proposta = { id: string; nome: string; ideia: string; porque: string; ganha: string; perde: string }
export type Resultado = {
  resumo: string
  /** Só no Design 3D: o ambiente como está, ou as duas propostas */
  fase?: 'atual' | 'propostas'
  propostas?: Proposta[]
  observacao?: string
  secoes?: { titulo: string; texto: string }[]
  tabelas?: { titulo: string; colunas: string[]; linhas: string[][] }[]
  desenho?: { svg: string; legenda: string }
  /** Código do 3D navegável. Só roda dentro do quadro isolado de Cena.tsx */
  cena?: { codigo: string; versoes?: string[]; fotos?: { nome: string; versao?: string | null; jpeg: string }[] }
  volumes?: Volume[]
  /** Só no Projeto executivo: o PDF fica em /api/estudio/trabalhos/{id}/caderno */
  caderno?: { paginas: number; pranchas: { tipo: string; titulo: string }[]; total?: string | null }
  achados?: Achado[]
  perguntas?: string[]
}
export type Decisao = 'CORRIGIR' | 'NAO_PROCEDE'
export type TrabalhoCompleto = Trabalho & {
  rodada: number
  comentario: string | null
  resultado: Resultado | null
  decisoes: Record<string, Decisao>
  /** Id da proposta que ela escolheu ao aprovar */
  escolha?: string | null
  /** Só enquanto espera a aprovação e há um agente depois deste */
  proximo?: { agente: string; jaPedido: boolean }
}

// Mesmos ids dos arquivos em estudio/.claude/agents/ e do enum Agente do servidor.
export const AGENTES = [
  {
    id: 'arquitetura',
    nome: 'Arquitetura',
    trabalho: 'Agente de arquitetura',
    faz: 'Monta programa de necessidades, setorização e alternativas de partido.',
    precisa: 'briefing e dados do terreno',
    exemplo: 'Ex.: três alternativas de setorização com a sala voltada para o jardim',
  },
  {
    id: 'design-3d',
    nome: 'Design 3D',
    trabalho: 'Agente de design 3D',
    faz: 'Monta o ambiente em 3D para você andar por dentro, com móveis, materiais e luz, e detalha os móveis: peças, ferragens e plano de corte.',
    precisa: 'medidas e fotos do ambiente, ou as medidas do móvel',
    exemplo: 'Ex.: 3D da sala com a estante em freijó, e a lista de peças dela em MDF 18 mm',
  },
  {
    id: 'projeto-executivo',
    nome: 'Projeto executivo',
    trabalho: 'Agente de projeto executivo',
    faz: 'Prepara lista de pranchas, memorial e quadros de esquadrias e acabamentos.',
    precisa: 'anteprojeto aprovado',
    exemplo: 'Ex.: quadro de esquadrias a partir da planta geral',
  },
  {
    id: 'revisao-de-executivos',
    nome: 'Revisão de executivos',
    trabalho: 'Agente de revisão de executivos',
    faz: 'Confere as pranchas e aponta cota ausente, divergência e item sem especificação.',
    precisa: 'pranchas em PDF',
    exemplo: 'Ex.: conferir as pranchas 01 a 09 antes da entrega',
  },
]

// Trabalha para o escritório, sem projeto: pede-se na tela Instagram e não entra em "Pedir trabalho".
const INSTAGRAM = { id: 'instagram', nome: 'Instagram', trabalho: 'Agente de Instagram' }

export function agente(id: string) {
  return AGENTES.find((a) => a.id === id) ?? (id === INSTAGRAM.id ? INSTAGRAM : undefined)
}

export const ROTULO_ESTADO: Record<EstadoTrabalho, string> = {
  PRONTO: 'Esperando você',
  ANDANDO: 'Em andamento',
  APROVADO: 'Aprovado',
  DEVOLVIDO: 'Refazendo com seu comentário',
  FALHOU: 'Não deu certo',
  PARADO: 'Parado',
}

export function abrivel(t: Trabalho): boolean {
  return t.estado === 'PRONTO' || t.estado === 'APROVADO' || t.estado === 'PARADO'
}

export const estaAndando = (t: { estado: EstadoTrabalho }) => t.estado === 'ANDANDO' || t.estado === 'DEVOLVIDO'

export const MSG_MUDOU = 'O trabalho já mudou. Atualize a tela.'
export const MSG_EXCLUIDO = 'Este trabalho foi excluído'

export type Resultado3 = { ok: boolean; msg: string }

/** Para o trabalho que está na fila ou andando. */
export async function pedirParar(id: string): Promise<Resultado3> {
  const r = await chamar(`/api/estudio/trabalhos/${id}/parar`, 'POST')
  if (r.status === 200) return { ok: true, msg: 'Trabalho parado' }
  if (r.status === 404) return { ok: false, msg: MSG_EXCLUIDO }
  return { ok: false, msg: r.status === 409 ? MSG_MUDOU : 'Não consegui parar. Tente de novo.' }
}

/** Exclui; com parar, para e exclui em um passo (trabalho andando). */
export async function pedirExcluir(id: string, parar: boolean): Promise<Resultado3> {
  const r = await chamar(`/api/estudio/trabalhos/${id}${parar ? '?parar=1' : ''}`, 'DELETE')
  if (r.status === 204) return { ok: true, msg: 'Trabalho excluído' }
  if (r.status === 404) return { ok: true, msg: MSG_EXCLUIDO }
  return { ok: false, msg: r.status === 409 ? MSG_MUDOU : 'Não consegui excluir. Tente de novo.' }
}

/** O PDF de um trabalho aprovado fica em Arquivos; a confirmação só avisa quando ele existe. Na dúvida, avisa. */
export async function temPdfGuardado(t: Trabalho): Promise<boolean> {
  if (t.estado !== 'APROVADO' || !t.projeto) return false
  const r = await chamar(`/api/projetos/${t.projeto.id}/arquivos`)
  if (r.status !== 200 || !Array.isArray(r.corpo)) return true
  return r.corpo.some((a: { versoes?: { agente?: string | null }[] }) => a.versoes?.some((v) => v.agente === t.agente))
}

const INTERVALO_MS = 5000

export type Estudio = { dados: DadosEstudio | null; falhou: boolean; atualizar: () => Promise<void> }

/** Uma consulta só para o menu, a tela Estúdio, o Painel e o projeto. Para com a aba escondida. */
export function useConsultaDoEstudio(ativo: boolean): Estudio {
  const [dados, setDados] = useState<DadosEstudio | null>(null)
  const [falhou, setFalhou] = useState(false)
  const pedido = useRef(0)
  const aplicado = useRef(0)

  const atualizar = useCallback(async () => {
    const n = ++pedido.current
    const r = await chamar('/api/estudio')
    if (n < aplicado.current) return
    aplicado.current = n
    if (r.status === 200 && Array.isArray(r.corpo?.trabalhos)) {
      setDados(r.corpo)
      setFalhou(false)
    } else setFalhou(true)
  }, [])

  useEffect(() => {
    if (!ativo) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void atualizar()
    const consultar = () => {
      if (!document.hidden) void atualizar()
    }
    const timer = window.setInterval(consultar, INTERVALO_MS)
    document.addEventListener('visibilitychange', consultar)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', consultar)
    }
  }, [ativo, atualizar])

  return { dados, falhou, atualizar }
}

export function useEstudio(): Estudio {
  return useOutletContext<Estudio>()
}
