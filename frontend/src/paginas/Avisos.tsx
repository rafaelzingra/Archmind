import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { chamar } from '../api'
import { dataBR } from './etapas'
import { INTERVALO_MS, type Aviso } from './pedidos'

export const EVENTO_AVISOS = 'archmind:avisos'

export function textoDoAviso(a: Aviso): string {
  if (a.tipo === 'NOVA_SOLICITACAO') return `Nova solicitação: ${a.solicitante}`
  if (a.tipo === 'ORCAMENTO_ATRASADO') return `Orçamento de ${a.solicitante} atrasado`
  return `Enviar orçamento de ${a.solicitante} até ${a.dia ? dataBR(a.dia) : ''}`
}

export default function Sino() {
  const [avisos, setAvisos] = useState<Aviso[]>([])
  const [aberto, setAberto] = useState(false)
  const sequencia = useRef(0)

  const carregar = useCallback(async () => {
    const minha = ++sequencia.current
    const r = await chamar('/api/avisos')
    if (minha !== sequencia.current) return // resposta antiga
    if (r.status === 200) setAvisos(r.corpo) // falha isolada mantém a lista atual
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar()
    const tique = window.setInterval(() => {
      if (!document.hidden) void carregar()
    }, INTERVALO_MS)
    const voltou = () => {
      if (!document.hidden) void carregar()
    }
    const mudou = () => void carregar()
    document.addEventListener('visibilitychange', voltou)
    window.addEventListener(EVENTO_AVISOS, mudou)
    return () => {
      window.clearInterval(tique)
      document.removeEventListener('visibilitychange', voltou)
      window.removeEventListener(EVENTO_AVISOS, mudou)
    }
  }, [carregar])

  return (
    <div className="sino">
      <button
        type="button"
        className="sino-botao"
        aria-label={avisos.length ? `Avisos, ${avisos.length} novos` : 'Avisos'}
        aria-expanded={aberto}
        onClick={() => setAberto(!aberto)}
      >
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4" />
        </svg>
        {avisos.length > 0 && <span className="sino-contagem">{avisos.length}</span>}
      </button>
      {aberto && (
        <div className="sino-painel" role="dialog" aria-label="Avisos">
          <div className="sino-topo">
            <strong>Avisos</strong>
            <button type="button" className="botao-claro" onClick={() => setAberto(false)}>
              Fechar
            </button>
          </div>
          {avisos.length === 0 ? (
            <p className="secundario">Nenhum aviso</p>
          ) : (
            <ul className="sino-lista">
              {avisos.map((a) => (
                <li key={`${a.tipo}-${a.cotacaoId}`}>
                  <Link
                    to={`/cotacoes/${a.cotacaoId}`}
                    className={a.tipo === 'ORCAMENTO_ATRASADO' ? 'aviso aviso-atrasado' : 'aviso'}
                    onClick={() => setAberto(false)}
                  >
                    {textoDoAviso(a)}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
