import { useState, type FormEvent } from 'react'
import { chamar, errosDeCampo, MSG_ERRO_GERAL } from '../api'
import Janela from './Janela'
import { textoDoQueFalta, type ConexaoIg } from './dadosInstagram'

export type ModoConexao = 'conectar' | 'desconectar'

type Props = {
  modo: ModoConexao
  conexao: ConexaoIg
  /** Depois de gravar algo no servidor: a tela recarrega e diz o que aconteceu */
  aoFeito: (recado: string) => void | Promise<void>
  aoFechar: () => void
}

function Erro({ texto }: { texto: string }) {
  if (!texto) return null
  return (
    <p role="alert" className="erro-form">
      {texto}
    </p>
  )
}

function Explicacao({ faltando, aoFechar }: { faltando: string[]; aoFechar: () => void }) {
  return (
    <div className="janela-form">
      <p>Para conectar, o Archmind precisa de um cadastro na Meta, que se faz uma vez só neste computador. Falta:</p>
      <ul className="ig-faltando">
        {textoDoQueFalta(faltando).map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <p className="secundario">
        O passo a passo está em <strong>docs/guia-meta.md</strong>. Até lá, os números seguem do jeito de sempre: você informa à mão.
      </p>
      <div className="acoes">
        <button type="button" className="botao-claro" autoFocus onClick={aoFechar}>
          Fechar
        </button>
      </div>
    </div>
  )
}

function Escolher({ conexao, aoFeito, aoFechar }: Pick<Props, 'conexao' | 'aoFeito' | 'aoFechar'>) {
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function escolher(id: string) {
    setErro('')
    setEnviando(true)
    const r = await chamar('/api/instagram/conexao/escolher', 'POST', { id })
    setEnviando(false)
    if (r.status === 200) await aoFeito('Instagram conectado')
    else if (r.status === 409) await aoFeito('')
    else setErro(MSG_ERRO_GERAL)
  }

  return (
    <div className="janela-form">
      <p>A Meta trouxe mais de uma conta. Qual delas é a do escritório?</p>
      <ul className="ig-contas">
        {conexao.contas.map((c) => (
          <li key={c.id}>
            <button type="button" className="botao-claro" disabled={enviando} onClick={() => escolher(c.id)}>
              {c.nome}
            </button>
          </li>
        ))}
      </ul>
      <Erro texto={erro} />
      <div className="acoes">
        <button type="button" className="botao-claro" onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </div>
  )
}

function Entrar({ aoFeito, aoFechar }: Pick<Props, 'aoFeito' | 'aoFechar'>) {
  const [token, setToken] = useState('')
  const [colando, setColando] = useState(false)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function entrar() {
    setErro('')
    setEnviando(true)
    const r = await chamar('/api/instagram/conexao/iniciar', 'POST')
    if (r.status === 200 && typeof r.corpo?.url === 'string') {
      window.location.assign(r.corpo.url)
      return
    }
    setEnviando(false)
    if (r.status === 409) await aoFeito('')
    else setErro(MSG_ERRO_GERAL)
  }

  async function colar(e: FormEvent) {
    e.preventDefault()
    if (!token.trim()) return setErro('Cole o token')
    setErro('')
    setEnviando(true)
    const r = await chamar('/api/instagram/conexao/token', 'POST', { token: token.trim() })
    setEnviando(false)
    if (r.status === 200) {
      await aoFeito(r.corpo?.situacao === 'ESCOLHER' ? '' : 'Instagram conectado')
    } else if (r.status === 422 || r.status === 400) setErro(r.corpo?.campos?.token ?? errosDeCampo(r).token ?? MSG_ERRO_GERAL)
    else if (r.status === 502) setErro('A Meta não respondeu. Tente de novo daqui a pouco')
    else if (r.status === 409) await aoFeito('')
    else setErro(MSG_ERRO_GERAL)
  }

  if (colando) {
    return (
      <form className="janela-form" onSubmit={colar} noValidate>
        <div className="campo">
          <label htmlFor="ig-token">Token de acesso</label>
          <textarea
            id="ig-token"
            rows={4}
            autoComplete="off"
            spellCheck={false}
            value={token}
            aria-invalid={erro ? true : undefined}
            onChange={(e) => setToken(e.target.value)}
          />
        </div>
        <p className="secundario">O token fica guardado só neste computador, cifrado, e nunca aparece na tela.</p>
        <Erro texto={erro} />
        <div className="acoes">
          <button type="submit" className="botao" disabled={enviando}>
            Conectar
          </button>
          <button type="button" className="botao-claro" onClick={() => setColando(false)}>
            Voltar
          </button>
        </div>
      </form>
    )
  }

  return (
    <div className="janela-form">
      <p>Ligue a conta profissional do Instagram do escritório para os números chegarem sozinhos.</p>
      <Erro texto={erro} />
      <div className="acoes ig-conexao-acoes">
        <button type="button" className="botao" disabled={enviando} onClick={entrar}>
          Entrar com o Facebook
        </button>
        <button type="button" className="botao-claro" onClick={() => setColando(true)}>
          Prefiro colar um token
        </button>
      </div>
      <div className="acoes">
        <button type="button" className="botao-discreto" onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </div>
  )
}

function Desconectar({ aoFeito, aoFechar }: Pick<Props, 'aoFeito' | 'aoFechar'>) {
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function desconectar() {
    setEnviando(true)
    const r = await chamar('/api/instagram/conexao', 'DELETE')
    setEnviando(false)
    if (r.status === 204) await aoFeito('Instagram desconectado')
    else setErro(MSG_ERRO_GERAL)
  }

  return (
    <div className="janela-form">
      <p>Os números e as publicações que já estão aqui continuam. O Archmind só para de buscar novos.</p>
      <Erro texto={erro} />
      <div className="acoes">
        <button type="button" className="botao" disabled={enviando} onClick={desconectar}>
          Desconectar
        </button>
        <button type="button" className="botao-claro" autoFocus onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </div>
  )
}

export default function JanelaConexao({ modo, conexao, aoFeito, aoFechar }: Props) {
  if (modo === 'desconectar') {
    return (
      <Janela titulo="Desconectar o Instagram?" aoFechar={aoFechar}>
        <Desconectar aoFeito={aoFeito} aoFechar={aoFechar} />
      </Janela>
    )
  }
  return (
    <Janela titulo="Conectar Instagram" aoFechar={aoFechar}>
      {conexao.situacao === 'NAO_CONFIGURADA' ? (
        <Explicacao faltando={conexao.faltando ?? []} aoFechar={aoFechar} />
      ) : conexao.situacao === 'ESCOLHER' ? (
        <Escolher conexao={conexao} aoFeito={aoFeito} aoFechar={aoFechar} />
      ) : (
        <Entrar aoFeito={aoFeito} aoFechar={aoFechar} />
      )}
    </Janela>
  )
}
