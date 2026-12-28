import { useEffect, useState } from 'react'
import { chamar } from '../api'
import type { Projeto } from './etapas'

// Desenho simples usado quando o projeto não tem planta (ou a imagem não carrega).
function Desenho() {
  return (
    <svg viewBox="0 0 240 150" className="planta-desenho" role="img" aria-label="Desenho de planta" focusable="false">
      <g fill="none" stroke="#15201c" strokeLinecap="square">
        <rect x="30" y="20" width="180" height="110" strokeWidth="4" />
        <path d="M30 80h90M120 20v110M120 70h90" strokeWidth="3" />
        <path d="M50 20h24M150 20h24M30 100v16M210 90v16" strokeWidth="6" stroke="#8a9a94" />
        <rect x="42" y="34" width="26" height="12" strokeWidth="1.5" />
        <rect x="140" y="34" width="34" height="18" strokeWidth="1.5" />
        <rect x="150" y="90" width="40" height="14" strokeWidth="1.5" />
        <rect x="44" y="96" width="46" height="10" strokeWidth="1.5" />
        <path d="M120 54a14 14 0 0 1 14 14" strokeWidth="1.5" />
      </g>
    </svg>
  )
}

export default function Planta({ projeto }: { projeto: Pick<Projeto, 'id' | 'planta'> }) {
  const planta = projeto.planta
  const chave = planta ? `${projeto.id}/${planta.arquivoId}/${planta.versao}` : ''
  const [carregada, setCarregada] = useState<{ chave: string; url: string | null } | null>(null)

  useEffect(() => {
    if (!planta) return
    let ativo = true
    void chamar(
      `/api/projetos/${encodeURIComponent(projeto.id)}/arquivos/${encodeURIComponent(planta.arquivoId)}/versoes/${planta.versao}/link`,
    ).then((r) => {
      if (!ativo) return
      setCarregada({ chave, url: r.status === 200 && typeof r.corpo?.url === 'string' ? r.corpo.url : null })
    })
    return () => {
      ativo = false
    }
  }, [chave, planta, projeto.id])

  const url = planta && carregada?.chave === chave ? carregada.url : null
  return (
    <div className="planta">
      {url ? (
        <img
          src={url}
          alt={`Planta de ${planta?.nome ?? ''}`}
          onError={() => setCarregada({ chave, url: null })}
        />
      ) : (
        <Desenho />
      )}
    </div>
  )
}
