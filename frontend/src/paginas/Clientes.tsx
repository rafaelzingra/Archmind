import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { chamar, errosDeCampo, MSG_ERRO_GERAL } from '../api'
import Campo from './Campo'
import type { Cliente } from './etapas'
import Janela from './Janela'

type Recusa = { id: string; nome: string }

function EditarCliente({
  cliente,
  aoFechar,
  aoSalvar,
}: {
  cliente: Cliente
  aoFechar: () => void
  aoSalvar: () => void
}) {
  const [nome, setNome] = useState(cliente.nome)
  const [email, setEmail] = useState(cliente.email ?? '')
  const [telefone, setTelefone] = useState(cliente.telefone ?? '')
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setCampos({})
    setErro('')
    setEnviando(true)
    const r = await chamar(`/api/clientes/${encodeURIComponent(cliente.id)}`, 'PUT', { nome, email, telefone })
    setEnviando(false)
    if (r.status === 200) aoSalvar()
    else if (r.status === 400) setCampos(errosDeCampo(r))
    else if (r.status === 409) setErro('Este cliente está arquivado. Traga o cliente de volta antes de editar')
    else setErro(MSG_ERRO_GERAL)
  }

  return (
    <Janela titulo="Editar cliente" aoFechar={aoFechar}>
      <form onSubmit={enviar} noValidate>
        <Campo rotulo="Nome do cliente" value={nome} onChange={(e) => setNome(e.target.value)} erro={campos.nome} />
        <Campo
          rotulo="E-mail"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          erro={campos.email}
        />
        <Campo
          rotulo="Telefone"
          type="tel"
          value={telefone}
          onChange={(e) => setTelefone(e.target.value)}
          erro={campos.telefone}
        />
        {erro && (
          <p role="alert" className="erro-form">
            {erro}
          </p>
        )}
        <div className="acoes">
          <button type="submit" className="botao" disabled={enviando}>
            Salvar
          </button>
          <button type="button" className="botao-claro" onClick={aoFechar}>
            Cancelar
          </button>
        </div>
      </form>
    </Janela>
  )
}

function ArquivarCliente({
  cliente,
  aoFechar,
  aoArquivar,
}: {
  cliente: Cliente
  aoFechar: () => void
  aoArquivar: () => void
}) {
  const [erro, setErro] = useState('')
  const [projetos, setProjetos] = useState<Recusa[]>([])
  const [enviando, setEnviando] = useState(false)

  async function confirmar() {
    setErro('')
    setProjetos([])
    setEnviando(true)
    const r = await chamar(`/api/clientes/${encodeURIComponent(cliente.id)}/arquivar`, 'POST', {})
    setEnviando(false)
    if (r.status === 200) aoArquivar()
    else if (r.status === 409 && r.corpo?.erro === 'cliente_com_projeto_ativo') {
      const lista: Recusa[] = r.corpo.projetos ?? []
      setErro(lista.length === 1 ? 'Este cliente ainda tem o projeto' : 'Este cliente ainda tem os projetos')
      setProjetos(lista)
    } else setErro(MSG_ERRO_GERAL)
  }

  return (
    <Janela titulo="Arquivar cliente" aoFechar={aoFechar}>
      <p>{cliente.nome} sai da lista e das escolhas. Dá para trazer de volta depois.</p>
      {erro && (
        <div role="alert" className="erro-form">
          <p>
            {erro}
            {projetos.map((p, i) => (
              <span key={p.id}>
                {i === 0 ? ' ' : i === projetos.length - 1 ? ' e ' : ', '}
                <Link to={`/projetos/${p.id}`}>{p.nome}</Link>
              </span>
            ))}
          </p>
        </div>
      )}
      <div className="acoes">
        <button type="button" className="botao" onClick={confirmar} disabled={enviando}>
          Arquivar
        </button>
        <button type="button" className="botao-claro" onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </Janela>
  )
}

export default function Clientes() {
  const [verArquivados, setVerArquivados] = useState(false)
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [carregando, setCarregando] = useState(true)
  const [falhou, setFalhou] = useState(false)
  const [editando, setEditando] = useState<Cliente | null>(null)
  const [arquivando, setArquivando] = useState<Cliente | null>(null)
  const [erro, setErro] = useState('')

  const carregar = useCallback(async (arquivados: boolean) => {
    setCarregando(true)
    const r = await chamar(`/api/clientes${arquivados ? '?arquivados=true' : ''}`)
    if (r.status === 200) {
      setClientes(r.corpo)
      setFalhou(false)
    } else setFalhou(true)
    setCarregando(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar(verArquivados)
  }, [carregar, verArquivados])

  async function trazerDeVolta(c: Cliente) {
    setErro('')
    const r = await chamar(`/api/clientes/${encodeURIComponent(c.id)}/restaurar`, 'POST', {})
    if (r.status === 200 || r.status === 404) await carregar(true)
    else setErro(MSG_ERRO_GERAL)
  }

  return (
    <>
      <div className="titulo-linha">
        <h1>{verArquivados ? 'Clientes arquivados' : 'Clientes'}</h1>
      </div>
      <div className="links-lista">
        {verArquivados ? (
          <button type="button" className="botao-texto" onClick={() => setVerArquivados(false)}>
            Voltar à lista
          </button>
        ) : (
          <>
            <button type="button" className="botao-texto" onClick={() => setVerArquivados(true)}>
              Arquivados
            </button>
            <Link to="/projetos" className="botao-texto">
              Voltar aos projetos
            </Link>
          </>
        )}
      </div>
      {carregando && <p role="status">Carregando...</p>}
      {falhou && <p role="alert">{MSG_ERRO_GERAL}</p>}
      {erro && (
        <p role="alert" className="erro-form">
          {erro}
        </p>
      )}
      {!carregando && !falhou && clientes.length === 0 && (
        <p className="secundario">{verArquivados ? 'Nenhum cliente arquivado.' : 'Nenhum cliente ainda'}</p>
      )}
      {!carregando && !falhou && clientes.length > 0 && (
        <ul className="cartoes">
          {clientes.map((c) => (
            <li key={c.id} className="cartao-projeto cliente-linha">
              <span className="cliente-dados">
                <strong>{c.nome}</strong>
                <span className="secundario">{[c.email, c.telefone].filter(Boolean).join(' · ') || 'Sem contato'}</span>
                {!verArquivados && (
                  <span className="secundario">
                    {c.projetosAtivos === 1 ? '1 projeto ativo' : `${c.projetosAtivos ?? 0} projetos ativos`}
                  </span>
                )}
              </span>
              <span className="projeto-acoes">
                {verArquivados ? (
                  <button type="button" className="botao-texto" onClick={() => trazerDeVolta(c)}>
                    Trazer de volta
                  </button>
                ) : (
                  <>
                    <button type="button" className="botao-texto" onClick={() => setEditando(c)}>
                      Editar
                    </button>
                    <button type="button" className="botao-texto" onClick={() => setArquivando(c)}>
                      Arquivar
                    </button>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      {editando && (
        <EditarCliente
          cliente={editando}
          aoFechar={() => setEditando(null)}
          aoSalvar={() => {
            setEditando(null)
            carregar(false)
          }}
        />
      )}
      {arquivando && (
        <ArquivarCliente
          cliente={arquivando}
          aoFechar={() => setArquivando(null)}
          aoArquivar={() => {
            setArquivando(null)
            carregar(false)
          }}
        />
      )}
    </>
  )
}
