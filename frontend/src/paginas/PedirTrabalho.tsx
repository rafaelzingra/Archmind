import { useEffect, useState, type FormEvent } from 'react'
import { chamar, errosDeCampo, MSG_ERRO_GERAL } from '../api'
import { AGENTES } from './dadosEstudio'
import type { Projeto } from './etapas'
import Janela from './Janela'
import { dizer } from './Recado'

export default function PedirTrabalho({
  agenteInicial = AGENTES[0].id,
  projetoInicial = '',
  aoFechar,
  aoPedir,
}: {
  agenteInicial?: string
  projetoInicial?: string
  aoFechar: () => void
  aoPedir: () => void
}) {
  const [projetos, setProjetos] = useState<Projeto[] | null>(null)
  const [escolhido, setEscolhido] = useState(agenteInicial)
  const [projeto, setProjeto] = useState(projetoInicial)
  const [pedido, setPedido] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    let ativo = true
    void chamar('/api/projetos').then((r) => {
      if (!ativo) return
      if (r.status !== 200) return setErro(MSG_ERRO_GERAL)
      setProjetos(r.corpo)
      setProjeto((p) => p || (r.corpo[0]?.id ?? ''))
    })
    return () => {
      ativo = false
    }
  }, [])

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!pedido.trim() || !projeto) return
    setErro('')
    setEnviando(true)
    const r = await chamar('/api/estudio/trabalhos', 'POST', { agente: escolhido, projetoId: projeto, pedido })
    setEnviando(false)
    if (r.status === 201) {
      dizer('Pedido enviado ao agente')
      aoPedir()
    } else setErro(errosDeCampo(r).pedido ?? MSG_ERRO_GERAL)
  }

  const semProjeto = projetos !== null && projetos.length === 0
  return (
    <Janela titulo="Pedir trabalho" aoFechar={aoFechar}>
      <form className="janela-form" onSubmit={enviar}>
        <label>
          Agente
          <select aria-label="Agente" value={escolhido} onChange={(e) => setEscolhido(e.target.value)}>
            {AGENTES.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Projeto
          <select aria-label="Projeto" value={projeto} onChange={(e) => setProjeto(e.target.value)} disabled={!projetos || semProjeto} required>
            {(projetos ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
        </label>
        {semProjeto && <p className="erro-form">Cadastre um projeto antes de pedir um trabalho</p>}
        <label>
          O que você precisa
          <textarea
            rows={3}
            required
            maxLength={4000}
            value={pedido}
            onChange={(e) => setPedido(e.target.value)}
            placeholder={AGENTES.find((a) => a.id === escolhido)?.exemplo}
          />
        </label>
        {erro && (
          <p role="alert" className="erro-form">
            {erro}
          </p>
        )}
        <div className="acoes">
          <button type="submit" className="botao" disabled={enviando || !projeto}>
            Enviar ao agente
          </button>
          <button type="button" className="botao-claro" onClick={aoFechar}>
            Cancelar
          </button>
        </div>
      </form>
    </Janela>
  )
}
