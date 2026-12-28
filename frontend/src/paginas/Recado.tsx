import { useEffect, useState } from 'react'

const DURACAO_MS = 3500
let mostrar: ((texto: string) => void) | null = null

/** Recado curto no rodapé depois de uma ação, como "Pedido enviado ao agente". */
export function dizer(texto: string) {
  mostrar?.(texto)
}

export default function Recado() {
  const [recado, setRecado] = useState({ texto: '', vez: 0 })

  useEffect(() => {
    mostrar = (texto) => setRecado((r) => ({ texto, vez: r.vez + 1 }))
    return () => {
      mostrar = null
    }
  }, [])

  useEffect(() => {
    if (!recado.texto) return
    const t = window.setTimeout(() => setRecado((r) => ({ ...r, texto: '' })), DURACAO_MS)
    return () => window.clearTimeout(t)
  }, [recado])

  return (
    <div role="status" className="recado">
      {recado.texto && <span>{recado.texto}</span>}
    </div>
  )
}
