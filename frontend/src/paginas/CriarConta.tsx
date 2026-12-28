import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { chamar, errosDeCampo, MSG_ERRO_GERAL } from '../api'
import { useSessao } from '../sessao'
import Campo from './Campo'
import Verificando from './Verificando'

export default function CriarConta() {
  const { estado, definirUsuario, recarregarEntrada } = useSessao()
  const navegar = useNavigate()
  const [valores, setValores] = useState({ escritorio: '', nome: '', email: '', senha: '' })
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (estado.fase === 'carregando') return <Verificando />
  if (estado.fase === 'logado') return <Navigate to="/projetos" replace />
  if (!estado.precisaCriarConta) return <Navigate to="/entrar" replace />

  const muda = (campo: keyof typeof valores) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValores({ ...valores, [campo]: e.target.value })

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setCampos({})
    setEnviando(true)
    const r = await chamar('/api/conta', 'POST', valores)
    setEnviando(false)
    if (r.status === 201) definirUsuario(r.corpo)
    else if (r.status === 400) setCampos(errosDeCampo(r))
    else if (r.status === 409) {
      await recarregarEntrada()
      navegar('/entrar', { replace: true })
    } else setErro(MSG_ERRO_GERAL)
  }

  return (
    <main className="cartao-central">
      <h1>Criar conta do escritório</h1>
      <form onSubmit={enviar} noValidate>
        <Campo rotulo="Nome do escritório" value={valores.escritorio} onChange={muda('escritorio')} erro={campos.escritorio} />
        <Campo rotulo="Seu nome" autoComplete="name" value={valores.nome} onChange={muda('nome')} erro={campos.nome} />
        <Campo rotulo="E-mail" type="email" autoComplete="username" value={valores.email} onChange={muda('email')} erro={campos.email} />
        <Campo
          rotulo="Senha (mínimo 10 caracteres)"
          type="password"
          autoComplete="new-password"
          value={valores.senha}
          onChange={muda('senha')}
          erro={campos.senha}
        />
        {erro && (
          <p role="alert" className="erro-form">
            {erro}
          </p>
        )}
        <button type="submit" className="botao" disabled={enviando}>
          Criar conta
        </button>
      </form>
    </main>
  )
}
