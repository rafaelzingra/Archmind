import { useCallback, useEffect, useRef, useState } from 'react'
import { chamar } from '../api'

export type Versao = {
  numero: number
  tamanho: number
  enviadoPor: { id: string; nome: string }
  /** Só na entrega aprovada de um agente */
  agente?: string | null
  criadoEm: string
  abreNaTela: boolean
}

export type Arquivo = { id: string; nome: string; versaoAtual: number; versoes: Versao[] }

export const LIMITE_BYTES = 50 * 1024 * 1024
export const INTERVALO_MS = 5000

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

// "2027-03-10T14:05:00Z" -> "10 mar 14:05" (no fuso do navegador)
export function dataHoraBR(iso: string): string {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getDate()} ${MESES[d.getMonth()]} ${p(d.getHours())}:${p(d.getMinutes())}`
}

// "enviou há 12 minutos", "enviou ontem", "enviou em 8 jan" (no fuso do navegador)
export function enviouQuando(iso: string, agora = new Date()): string {
  const d = new Date(iso)
  const minutos = Math.floor((agora.getTime() - d.getTime()) / 60000)
  if (minutos < 1) return 'enviou agora'
  const dia = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 86400000
  const dias = dia(agora) - dia(d)
  if (dias <= 0) {
    if (minutos < 60) return `enviou há ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}`
    const horas = Math.floor(minutos / 60)
    return `enviou há ${horas} ${horas === 1 ? 'hora' : 'horas'}`
  }
  if (dias === 1) return 'enviou ontem'
  const ano = d.getFullYear() === agora.getFullYear() ? '' : ` ${d.getFullYear()}`
  return `enviou em ${d.getDate()} ${MESES[d.getMonth()]}${ano}`
}

export function tamanhoBR(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024).toLocaleString('pt-BR')} KB`
  return `${(bytes / (1024 * 1024)).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`
}

export function extensaoDe(nome: string): string {
  const i = nome.lastIndexOf('.')
  return i < 0 ? '' : nome.slice(i + 1).toLowerCase()
}

export function semExtensao(nome: string): string {
  const i = nome.lastIndexOf('.')
  return i <= 0 ? nome : nome.slice(0, i)
}

/**
 * Consulta a lista a cada 5 s. Para com a aba escondida e consulta na hora ao voltar.
 * Resposta que chega depois de uma mais nova é descartada. Falha isolada não mostra erro.
 */
export function useArquivos(projetoId: string) {
  const [arquivos, setArquivos] = useState<Arquivo[] | null>(null)
  const [falhou, setFalhou] = useState(false)
  const pedido = useRef(0)
  const aplicado = useRef(0)
  const falhas = useRef(0)
  const carregado = useRef(false)

  const atualizar = useCallback(async () => {
    const n = ++pedido.current
    const r = await chamar(`/api/projetos/${encodeURIComponent(projetoId)}/arquivos`)
    if (n < aplicado.current) return
    if (r.status === 200 && Array.isArray(r.corpo)) {
      aplicado.current = n
      falhas.current = 0
      carregado.current = true
      setArquivos(r.corpo)
      setFalhou(false)
    } else {
      falhas.current += 1
      if (!carregado.current || falhas.current >= 2) setFalhou(true)
    }
  }, [projetoId])

  useEffect(() => {
    let timer: number | undefined
    const parar = () => {
      if (timer !== undefined) window.clearInterval(timer)
      timer = undefined
    }
    const iniciar = () => {
      parar()
      timer = window.setInterval(atualizar, INTERVALO_MS)
    }
    const aoMudarVisibilidade = () => {
      if (document.hidden) parar()
      else {
        atualizar()
        iniciar()
      }
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    atualizar()
    if (!document.hidden) iniciar()
    document.addEventListener('visibilitychange', aoMudarVisibilidade)
    return () => {
      parar()
      document.removeEventListener('visibilitychange', aoMudarVisibilidade)
    }
  }, [atualizar])

  return { arquivos, falhou, atualizar }
}
