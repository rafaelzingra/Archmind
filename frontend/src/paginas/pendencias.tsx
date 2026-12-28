import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { chamar } from '../api'
import type { Conta } from './dinheiro'
import { itensPrecisaDeVoce, type Item } from './dadosPainel'
import type { Trabalho } from './dadosEstudio'
import { hojeISO } from './etapas'
import type { Tarefa } from './dadosTarefas'
import { INTERVALO_MS, type Aviso, type Cotacao } from './pedidos'

export const EVENTO_AVISOS = 'archmind:avisos'

type Dados = { avisos: Aviso[]; cotacoes: Cotacao[]; contas: Conta[]; tarefas: Tarefa[] }
export type Nome = keyof Dados
type Fonte<T> = { estado: 'carregando' | 'ok' | 'erro'; dados?: T }
type Fontes = { [N in Nome]?: Fonte<Dados[N]> }

const DO_TITULAR: Nome[] = ['avisos', 'cotacoes', 'contas', 'tarefas']
const DA_EQUIPE: Nome[] = ['tarefas']

type Pendencias = {
  fontes: Fontes
  // Pedidos NOVO mais orçamentos A_ENVIAR; undefined enquanto as cotações não carregaram.
  contadorCotacoes: number | undefined
  carregando: boolean
  falhas: Nome[]
  recarregar: (quais?: Nome[]) => Promise<void>
}

const Ctx = createContext<Pendencias | null>(null)

function usar<T>(f: Fonte<T> | undefined): T | undefined {
  return f && f.estado !== 'erro' ? f.dados : undefined
}

export function PendenciasProvider({ titular, children }: { titular: boolean; children: ReactNode }) {
  const [fontes, setFontes] = useState<Fontes>({})
  const sequencia = useRef<Partial<Record<Nome, number>>>({})
  const nomes = useMemo(() => (titular ? DO_TITULAR : DA_EQUIPE), [titular])

  const recarregar = useCallback(
    async (quais?: Nome[]) => {
      const alvo = quais ?? nomes
      await Promise.allSettled(
        alvo.map(async (n) => {
          const minha = (sequencia.current[n] = (sequencia.current[n] ?? 0) + 1)
          setFontes((f) => (f[n]?.estado === 'ok' ? f : { ...f, [n]: { estado: 'carregando', dados: f[n]?.dados } }))
          const r = await chamar(`/api/${n}`)
          if (minha !== sequencia.current[n]) return // resposta antiga
          const ok = r.status === 200 && Array.isArray(r.corpo)
          // falha isolada mantém o que já carregou
          setFontes((f) => ({ ...f, [n]: ok ? { estado: 'ok', dados: r.corpo } : { estado: 'erro', dados: f[n]?.dados } }))
        }),
      )
    },
    [nomes],
  )

  useEffect(() => {
    void recarregar()
    const tique = window.setInterval(() => {
      if (!document.hidden) void recarregar()
    }, INTERVALO_MS)
    const voltou = () => {
      if (!document.hidden) void recarregar()
    }
    const mudou = () => void recarregar()
    document.addEventListener('visibilitychange', voltou)
    window.addEventListener(EVENTO_AVISOS, mudou)
    return () => {
      window.clearInterval(tique)
      document.removeEventListener('visibilitychange', voltou)
      window.removeEventListener(EVENTO_AVISOS, mudou)
    }
  }, [recarregar])

  const valor = useMemo<Pendencias>(() => {
    const cotacoes = usar(fontes.cotacoes)
    return {
      fontes,
      contadorCotacoes: titular && cotacoes ? cotacoes.filter((c) => c.situacao === 'NOVO' || c.situacao === 'A_ENVIAR').length : undefined,
      carregando: nomes.some((n) => !fontes[n] || (fontes[n]?.estado === 'carregando' && !fontes[n]?.dados)) && nomes.every((n) => fontes[n]?.estado !== 'erro'),
      falhas: nomes.filter((n) => fontes[n]?.estado === 'erro'),
      recarregar,
    }
  }, [fontes, nomes, titular, recarregar])

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export function usePendencias(): Pendencias {
  const c = useContext(Ctx)
  if (!c) throw new Error('PendenciasProvider ausente')
  return c
}

export type ListaPrecisaDeVoce = {
  itens: Item[]
  total: number
  carregando: boolean
  falhas: Nome[]
  recarregar: (quais?: Nome[]) => Promise<void>
}

// Única fonte da lista "Precisa de você", usada pelo painel e pelo sino (R1).
export function useListaPrecisaDeVoce(trabalhos?: Trabalho[]): ListaPrecisaDeVoce {
  const { fontes, carregando, falhas, recarregar } = usePendencias()
  const itens = useMemo(
    () =>
      itensPrecisaDeVoce(
        {
          avisos: usar(fontes.avisos),
          contas: usar(fontes.contas),
          tarefas: usar(fontes.tarefas),
          cotacoes: usar(fontes.cotacoes),
          trabalhos,
        },
        hojeISO(),
      ),
    [fontes, trabalhos],
  )
  return { itens, total: itens.length, carregando, falhas, recarregar }
}
