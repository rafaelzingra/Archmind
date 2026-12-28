import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { chamar, MSG_ERRO_GERAL } from '../api'
import { useSessao } from '../sessao'
import Campo from './Campo'
import Verificando from './Verificando'

export default function Entrar() {
  const { estado, definirUsuario } = useSessao()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (estado.fase === 'carregando') return <Verificando />
  if (estado.fase === 'logado') return <Navigate to="/projetos" replace />
  if (estado.precisaCriarConta) return <Navigate to="/criar-conta" replace />

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    const r = await chamar('/api/sessao', 'POST', { email, senha })
    setEnviando(false)
    if (r.status === 200) definirUsuario(r.corpo)
    else if (r.status === 401) setErro('E-mail ou senha incorretos')
    else if (r.status === 429) setErro('Muitas tentativas. Tente de novo em alguns minutos')
    else setErro(MSG_ERRO_GERAL)
  }

  return (
    <main className="cartao-central">
      <h1>Entrar</h1>
      <form onSubmit={enviar} noValidate>
        <Campo rotulo="E-mail" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Campo rotulo="Senha" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        {erro && (
          <p role="alert" className="erro-form">
            {erro}
          </p>
        )}
        <button type="submit" className="botao" disabled={enviando}>
          Entrar
        </button>
      </form>
    </main>
  )
}
