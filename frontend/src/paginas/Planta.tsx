import { useEffect, useState } from 'react'
import { chamar } from '../api'
import type { Projeto } from './etapas'

// Desenho simples usado quando o projeto não tem planta (ou a imagem não carrega).
function Desenho() {
  return (
    <svg viewBox="0 0 200 130" className="planta-desenho" fill="none" stroke="#15201c" role="img" aria-label="Desenho de planta" focusable="false">
      <path strokeWidth="0.8" stroke="#55615c" d="M54 10L54 22A12 12 0 0 0 66 10M46 75L46 87A12 12 0 0 0 58 75M110 75L110 87A12 12 0 0 1 98 75M130 28L142 28A12 12 0 0 1 130 40M130 56L142 56A12 12 0 0 1 130 68M22 8.4H46V11.6H22ZM22 10H46M90 8.4H116V11.6H90ZM90 10H116M146 8.4H176V11.6H146ZM146 10H176M188.4 20H191.6V40H188.4ZM190 20V40M188.4 56H191.6V76H188.4ZM190 56V76M28 118.4H60V121.6H28ZM28 120H60M100 118.4H112V121.6H100ZM100 120H112M18 32H28V62H18ZM40 42H58V54H40ZM86 24H114V42H86ZM160 14H184V38H160ZM160 54H184V80H160ZM14 107H66V115H14ZM80 109H88V117H80ZM116 102H126V116H116Z" />
      <path strokeWidth="3" strokeLinecap="square" d="M10 10H22M46 10H54M66 10H90M116 10H146M176 10H190V20M190 40V56M190 76V85H130V120H112M100 120H60M28 120H10V10M10 75H46M58 75H75V120M75 75H98M110 75H130M130 10V28M130 40V56M130 68V120M130 48H190" />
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
