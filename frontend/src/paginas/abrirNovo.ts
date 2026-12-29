import { createContext, useContext } from 'react'
import type { TipoNovo } from './dadosNovo'

// O Layout guarda se o "Novo" está aberto; as telas pedem para abrir já em um tipo.
export const AbrirNovo = createContext<(tipo?: TipoNovo) => void>(() => {})

export function useNovo() {
  return { abrir: useContext(AbrirNovo) }
}
