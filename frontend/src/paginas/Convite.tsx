import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { chamar, errosDeCampo, MSG_ERRO_GERAL } from '../api'
import { useSessao } from '../sessao'
import Campo from './Campo'
import Verificando from './Verificando'

type Dados = { email: string; papel: string; escritorio: string }

export default function Convite() {
  const { token } = useParams()
  const { estado, definirUsuario } = useSessao()
  const [dados, setDados] = useState<Dados | 'invalido' | 'carregando'>('carregando')
  const [nome, setNome] = useState('')
  const [senha, setSenha] = useState('')
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    let ativo = true
    chamar(`/api/convites/${encodeURIComponent(token ?? '')}`).then((r) => {
      if (!ativo) return
      setDados(r.status === 200 ? r.corpo : 'invalido')
    })
    return () => {
      ativo = false
    }
  }, [token])

  if (estado.fase === 'logado') return <Navigate to="/projetos" replace />
  if (estado.fase === 'carregando' || dados === 'carregando') return <Verificando />
  if (dados === 'invalido') {
    return (
      <main className="cartao-central">
        <h1>Convite</h1>
        <p role="alert">Convite inválido ou vencido</p>
        <Link to="/entrar">Ir para a entrada</Link>
      </main>
    )
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setCampos({})
    setEnviando(true)
    const r = await chamar(`/api/convites/${encodeURIComponent(token ?? '')}/aceite`, 'POST', { nome, senha })
    setEnviando(false)
    if (r.status === 201) definirUsuario(r.corpo)
    else if (r.status === 400) setCampos(errosDeCampo(r))
    else if (r.status === 404) setDados('invalido')
    else setErro(MSG_ERRO_GERAL)
  }

  return (
    <main className="cartao-central">
      <h1>Convite para {dados.escritorio}</h1>
      <p className="secundario">
        Você entra como {dados.papel === 'TITULAR' ? 'titular' : 'equipe'} com o e-mail {dados.email}.
      </p>
      <form onSubmit={enviar} noValidate>
        <Campo rotulo="Seu nome" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} erro={campos.nome} />
        <Campo
          rotulo="Senha (mínimo 10 caracteres)"
          type="password"
          autoComplete="new-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          erro={campos.senha}
        />
        {erro && (
          <p role="alert" className="erro-form">
            {erro}
          </p>
        )}
        <button type="submit" className="botao" disabled={enviando}>
          Criar minha conta
        </button>
      </form>
    </main>
  )
}
