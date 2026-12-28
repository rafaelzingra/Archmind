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

const Ctx = createContext<Contexto | null>(null)

async function buscarEntrada(): Promise<boolean> {
  const r = await chamar('/api/entrada')
  return r.status === 200 ? r.corpo?.precisaCriarConta === true : false
}

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ fase: 'carregando' })

  useEffect(() => {
    let ativo = true
    ;(async () => {
      const r = await chamar('/api/sessao')
      if (!ativo) return
      if (r.status === 200) {
        setEstado({ fase: 'logado', usuario: r.corpo })
        return
      }
      const precisa = await buscarEntrada()
      if (ativo) setEstado({ fase: 'anonimo', precisaCriarConta: precisa })
    })()
    return () => {
      ativo = false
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
