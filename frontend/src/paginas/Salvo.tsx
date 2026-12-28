import { useEffect, useState } from 'react'

export const SALVO_MS = 3000

// Aviso "Salvo" que some sozinho e não bloqueia a tela. `chave` muda a cada novo salvamento.
export default function Salvo({ chave }: { chave: number }) {
  const [visivel, setVisivel] = useState(chave > 0)
  useEffect(() => {
    if (chave === 0) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisivel(true)
    const t = window.setTimeout(() => setVisivel(false), SALVO_MS)
    return () => window.clearTimeout(t)
  }, [chave])
  if (!visivel) return null
  return (
    <div role="status" className="salvo">
      Salvo
    </div>
  )
}
