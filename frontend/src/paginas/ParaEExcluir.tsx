import { useState } from 'react'
import { useSessao } from '../sessao'
import ConfirmarExclusao from './ConfirmarExclusao'
import { estaAndando, pedirExcluir, pedirParar, temPdfGuardado, type EstadoTrabalho } from './dadosEstudio'
import { dizer } from './Recado'

export type AlvoDoParar = {
  id: string
  titulo: string
  estado: EstadoTrabalho
  agente: string
  projeto: { id: string; nome: string } | null
}

type Props = {
  t: AlvoDoParar
  /** Recarrega a tela depois de parar ou excluir */
  aoMudar: () => Promise<void> | void
  /** Chamado depois de excluir, para quem precisa sair da tela */
  aoExcluir?: () => void
  /** No painel do Instagram: só "Parar" e "Excluir", sem "Parar e excluir" */
  simples?: boolean
}

/** "Parar", "Parar e excluir" e "Excluir" do trabalho, com a janela de confirmação. */
export default function ParaEExcluir({ t, aoMudar, aoExcluir, simples }: Props) {
  const { estado } = useSessao()
  const [confirmando, setConfirmando] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [pdf, setPdf] = useState(false)
  // O trabalho do Instagram só o titular vê e, por isso, só ele para ou exclui
  if (t.agente === 'instagram' && !(estado.fase === 'logado' && estado.usuario.papel === 'TITULAR')) return null
  const andando = estaAndando(t)

  async function parar() {
    setOcupado(true)
    const r = await pedirParar(t.id)
    setOcupado(false)
    dizer(r.msg)
    await aoMudar()
  }

  async function abrir() {
    setOcupado(true)
    setPdf(await temPdfGuardado(t as never))
    setOcupado(false)
    setConfirmando(true)
  }

  async function excluir(): Promise<string> {
    const r = await pedirExcluir(t.id, andando)
    if (!r.ok) {
      if (r.msg.startsWith('O trabalho já mudou')) await aoMudar()
      return r.msg
    }
    setConfirmando(false)
    dizer(r.msg)
    // Quem sai da tela depois de excluir não recarrega o trabalho que já não existe
    if (aoExcluir) aoExcluir()
    else await aoMudar()
    return ''
  }

  return (
    <>
      {andando && (
        <button type="button" className="botao-claro" disabled={ocupado} aria-label={`Parar: ${t.titulo}`} onClick={() => void parar()}>
          Parar
        </button>
      )}
      {(!andando || !simples) && (
        <button
          type="button"
          className={andando ? 'botao-claro acao-discreta' : 'botao-claro'}
          disabled={ocupado}
          aria-label={`${andando ? 'Parar e excluir' : 'Excluir'}: ${t.titulo}`}
          onClick={() => void abrir()}
        >
          {andando ? 'Parar e excluir' : 'Excluir'}
        </button>
      )}
      {confirmando && (
        <ConfirmarExclusao nome={t.titulo} parando={andando} avisoPdf={pdf} aoConfirmar={excluir} aoFechar={() => setConfirmando(false)} />
      )}
    </>
  )
}
