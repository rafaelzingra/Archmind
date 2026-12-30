import { useState } from 'react'
import Janela from './Janela'

type Props = {
  /** Nome do trabalho, como aparece na lista */
  nome: string
  /** Trabalho andando: o agente para e o trabalho some, em um passo */
  parando: boolean
  /** O PDF da entrega aprovada continua em Arquivos */
  avisoPdf: boolean
  /** Devolve a mensagem de erro, ou vazio quando deu certo */
  aoConfirmar: () => Promise<string>
  aoFechar: () => void
}

/** Confirmação de "Excluir" e "Parar e excluir" do Estúdio e do pedido de Instagram. */
export default function ConfirmarExclusao({ nome, parando, avisoPdf, aoConfirmar, aoFechar }: Props) {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const verbo = parando ? 'Parar e excluir' : 'Excluir'

  async function confirmar() {
    setOcupado(true)
    setErro('')
    const msg = await aoConfirmar()
    setOcupado(false)
    if (msg) setErro(msg)
  }

  return (
    <Janela titulo={`${verbo} este trabalho?`} aoFechar={aoFechar}>
      <div className="confirmar-exclusao">
        <p className="confirmar-nome">{nome}</p>
        {parando && <p>O agente para agora e o trabalho some da lista.</p>}
        <p>Não dá para desfazer.</p>
        {avisoPdf && <p>O PDF desta entrega continua em Arquivos.</p>}
        {erro && (
          <p role="alert" className="erro-form">
            {erro}
          </p>
        )}
        <div className="acoes">
          <button type="button" className="botao-claro" disabled={ocupado} onClick={aoFechar}>
            Cancelar
          </button>
          <button type="button" className="botao botao-perigo" disabled={ocupado} onClick={() => void confirmar()}>
            {verbo}
          </button>
        </div>
      </div>
    </Janela>
  )
}
