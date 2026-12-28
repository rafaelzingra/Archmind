import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { chamar, definirAoExpirar, type Usuario } from './api'

type Estado =
  | { fase: 'carregando' }
  | { fase: 'anonimo'; precisaCriarConta: boolean }
  | { fase: 'logado'; usuario: Usuario }

type Contexto = {
  estado: Estado
  definirUsuario: (u: Usuario) => void
  sair: () => Promise<void>
  recarregarEntrada: () => Promise<void>
}

const ESPERA_MS = 2000

const Ctx = createContext<Contexto | null>(null)

async function buscarEntrada(): Promise<boolean> {
  const r = await chamar('/api/entrada')
  return r.status === 200 ? r.corpo?.precisaCriarConta === true : false
}

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ fase: 'carregando' })

  useEffect(() => {
    let ativo = true
    let espera: ReturnType<typeof setTimeout> | undefined
    const buscar = async () => {
      const r = await chamar('/api/sessao')
      if (!ativo) return
      if (r.status === 200) {
        setEstado({ fase: 'logado', usuario: r.corpo })
        return
      }
      // O servidor ainda está subindo ou caiu: tenta de novo, em vez de mostrar a tela de entrada.
      if (r.status !== 401) {
        espera = setTimeout(buscar, ESPERA_MS)
        return
      }
      const precisa = await buscarEntrada()
      if (ativo) setEstado({ fase: 'anonimo', precisaCriarConta: precisa })
    }
    void buscar()
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [])

  const definirUsuario = useCallback((usuario: Usuario) => setEstado({ fase: 'logado', usuario }), [])

  const recarregarEntrada = useCallback(async () => {
    const precisa = await buscarEntrada()
    setEstado({ fase: 'anonimo', precisaCriarConta: precisa })
  }, [])

  useEffect(() => {
    definirAoExpirar(() => {
      void recarregarEntrada()
    })
    return () => definirAoExpirar(null)
  }, [recarregarEntrada])

  const sair = useCallback(async () => {
    await chamar('/api/sessao', 'DELETE')
    await recarregarEntrada()
  }, [recarregarEntrada])

  const valor = useMemo(
    () => ({ estado, definirUsuario, sair, recarregarEntrada }),
    [estado, definirUsuario, sair, recarregarEntrada],
  )
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export function useSessao(): Contexto {
  const c = useContext(Ctx)
  if (!c) throw new Error('SessaoProvider ausente')
  return c
}
