import { useSyncExternalStore } from 'react'

const CONSULTA = '(min-width: 1024px)'

/** Verdadeiro em tela larga, onde a grade, o arrastar e a lista ao lado do detalhe cabem. */
export function useComputador(): boolean {
  return useSyncExternalStore(
    (aviso) => {
      const m = window.matchMedia(CONSULTA)
      m.addEventListener('change', aviso)
      return () => m.removeEventListener('change', aviso)
    },
    () => window.matchMedia(CONSULTA).matches,
  )
}
