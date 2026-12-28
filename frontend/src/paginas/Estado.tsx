import { useEffect, useState } from 'react'

type Situacao = 'carregando' | 'ok' | 'indisponivel'

export default function Estado() {
  const [situacao, setSituacao] = useState<Situacao>('carregando')

  useEffect(() => {
    fetch('/api/saude')
      .then((r) => setSituacao(r.ok ? 'ok' : 'indisponivel'))
      .catch(() => setSituacao('indisponivel'))
  }, [])

  return (
    <main className="cartao-central">
      <h1>Archmind</h1>
      <div role="status">
        {situacao === 'carregando' && <p>Verificando o servidor...</p>}
        {situacao === 'ok' && (
          <>
            <p>Servidor: ok</p>
            <p>Banco: ok</p>
          </>
        )}
        {situacao === 'indisponivel' && <p>Servidor indisponível</p>}
      </div>
    </main>
  )
}
