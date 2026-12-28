import { useState } from 'react'
import Janela from './Janela'
import LinhaPendencia from './LinhaPendencia'
import { usePendencias } from './pendencias'

function Falha({ aoTentar, texto }: { aoTentar: () => void; texto: string }) {
  return (
    <div role="alert" className="painel-falha">
      <span>{texto}</span>
      <button type="button" className="botao-claro" onClick={aoTentar}>
        Tentar de novo
      </button>
    </div>
  )
}

function Lateral({ aoFechar }: { aoFechar: () => void }) {
  const { itens, carregando, falhas, recarregar } = usePendencias()
  const tudoFalhou = falhas.length > 0 && itens.length === 0
  return (
    <Janela titulo="Avisos" aoFechar={aoFechar} lateral>
      {carregando && <p role="status">Carregando...</p>}
      {!carregando && tudoFalhou && <Falha texto="Não foi possível carregar" aoTentar={() => void recarregar(falhas)} />}
      {!carregando && !tudoFalhou && falhas.length > 0 && (
        <Falha texto="Lista incompleta: parte não foi carregada" aoTentar={() => void recarregar(falhas)} />
      )}
      {!carregando && falhas.length === 0 && itens.length === 0 && <p className="secundario">Nada pede decisão agora</p>}
      {itens.length > 0 && (
        <ul className="lista painel-lista">
          {itens.map((i) => (
            <LinhaPendencia key={i.chave} item={i} aoIr={aoFechar} />
          ))}
        </ul>
      )}
    </Janela>
  )
}

export default function Sino() {
  const [aberto, setAberto] = useState(false)
  const { total } = usePendencias()

  return (
    <>
      <button
        type="button"
        className="sino-botao"
        aria-label={total ? `Avisos, ${total} novos` : 'Avisos'}
        aria-haspopup="dialog"
        onClick={() => setAberto(true)}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4" />
        </svg>
        {total > 0 && <span className="sino-contagem">{total}</span>}
      </button>
      {aberto && <Lateral aoFechar={() => setAberto(false)} />}
    </>
  )
}
