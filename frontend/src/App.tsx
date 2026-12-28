import { useEffect, useState } from 'react'

type Estado = 'carregando' | 'ok' | 'indisponivel'

export default function App() {
  const [estado, setEstado] = useState<Estado>('carregando')

  useEffect(() => {
    fetch('/api/saude')
      .then((r) => setEstado(r.ok ? 'ok' : 'indisponivel'))
      .catch(() => setEstado('indisponivel'))
  }, [])

  return (
    <main style={{ fontFamily: 'sans-serif', padding: 24 }}>
      <h1>Archmind</h1>
      <div role="status">
        {estado === 'carregando' && <p>Verificando o servidor...</p>}
        {estado === 'ok' && (
          <>
            <p>Servidor: ok</p>
            <p>Banco: ok</p>
          </>
        )}
        {estado === 'indisponivel' && <p>Servidor indisponível</p>}
      </div>
    </main>
  )
}
