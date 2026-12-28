import { useState } from 'react'
import Janela from './Janela'
import LinhaPendencia from './LinhaPendencia'
import type { Trabalho } from './dadosEstudio'
import { useListaPrecisaDeVoce } from './pendencias'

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

function Lateral({ aoFechar, trabalhos }: { aoFechar: () => void; trabalhos?: Trabalho[] }) {
  const { itens, carregando, falhas, recarregar } = useListaPrecisaDeVoce(trabalhos)
  const tudoFalhou = falhas.length > 0 && itens.length === 0
  return (
    <Janela titulo="Avisos" aoFechar={aoFechar} lateral>
      {carregando && <p role="status">Carregando...</p>}
      {!carregando && tudoFalhou && <Falha texto="Não foi possível carregar" aoTentar={() => void recarregar(falhas)} />}
      {!carregando && !tudoFalhou && falhas.length > 0 && (
        <Falha texto="Lista incompleta: parte não foi carregada" aoTentar={() => void recarregar(falhas)} />
      )}
      {!carregando && falhas.length === 0 && itens.length === 0 && <p className="secundario">Nada esperando decisão. Bom momento para olhar os projetos.</p>}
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

export default function Sino({ trabalhos }: { trabalhos?: Trabalho[] }) {
  const [aberto, setAberto] = useState(false)
  const { total } = useListaPrecisaDeVoce(trabalhos)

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
      {aberto && <Lateral aoFechar={() => setAberto(false)} trabalhos={trabalhos} />}
    </>
  )
}
