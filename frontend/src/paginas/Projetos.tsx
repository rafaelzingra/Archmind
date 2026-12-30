import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { chamar, errosDeCampo, MSG_ERRO_GERAL } from '../api'
import Campo from './Campo'
import { numeroBR } from '../numero'
import { area, marcoTexto, ROTULO_ETAPA, TIPOS_SUGERIDOS, vencido, type Cliente, type Projeto } from './etapas'
import Planta from './Planta'


const NOVO = 'novo'

function NovoProjeto({ clientes, aoCancelar }: { clientes: Cliente[]; aoCancelar: () => void }) {
  const navegar = useNavigate()
  const [nome, setNome] = useState('')
  const [prazo, setPrazo] = useState('')
  const [areaTxt, setAreaTxt] = useState('')
  const [tipo, setTipo] = useState('')
  const [local, setLocal] = useState('')
  const [marco, setMarco] = useState('')
  const [escolha, setEscolha] = useState(clientes.length ? '' : NOVO)
  const [cNome, setCNome] = useState('')
  const [cEmail, setCEmail] = useState('')
  const [cTelefone, setCTelefone] = useState('')
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setCampos({})
    setErro('')
    const corpo: Record<string, unknown> = {
      nome,
      prazo: prazo || null,
      areaM2: numeroBR(areaTxt),
    }
    if (tipo) corpo.tipo = tipo
    if (local) corpo.local = local
    if (marco) corpo.marcoRotulo = marco
    if (escolha === NOVO) corpo.cliente = { nome: cNome, email: cEmail, telefone: cTelefone }
    else if (escolha) corpo.clienteId = escolha
    setEnviando(true)
    const r = await chamar('/api/projetos', 'POST', corpo)
    setEnviando(false)
    if (r.status === 201) navegar(`/projetos/${r.corpo.id}`)
    else if (r.status === 400) setCampos(errosDeCampo(r))
    else if (r.status === 404) setCampos({ cliente: 'Escolha um cliente válido' })
    else setErro(MSG_ERRO_GERAL)
  }

  return (
    <section className="bloco" aria-labelledby="t-novo">
      <h2 id="t-novo">Novo projeto</h2>
      <form onSubmit={enviar} noValidate>
        <Campo rotulo="Nome do projeto" value={nome} onChange={(e) => setNome(e.target.value)} erro={campos.nome} />
        <div className="linha-campos">
          <Campo rotulo="Prazo" type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} erro={campos.prazo} />
          <Campo
            rotulo="Área (m²)"
            inputMode="decimal"
            value={areaTxt}
            onChange={(e) => setAreaTxt(e.target.value)}
            erro={campos.areaM2}
          />
        </div>
        <div className="linha-campos">
          <Campo
            rotulo="Tipo (opcional)"
            list="tipos-projeto"
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            erro={campos.tipo}
          />
          <Campo rotulo="Local (opcional)" value={local} onChange={(e) => setLocal(e.target.value)} erro={campos.local} />
        </div>
        <datalist id="tipos-projeto">
          {TIPOS_SUGERIDOS.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        <Campo
          rotulo="Rótulo do marco (opcional)"
          placeholder="Entrega"
          value={marco}
          onChange={(e) => setMarco(e.target.value)}
          erro={campos.marcoRotulo}
        />
        <div className="campo">
          <label htmlFor="cliente-escolha">Cliente</label>
          <select
            id="cliente-escolha"
            value={escolha}
            onChange={(e) => setEscolha(e.target.value)}
            aria-invalid={campos.cliente ? true : undefined}
          >
            <option value="">Escolha um cliente</option>
            {clientes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
            <option value={NOVO}>Novo cliente</option>
          </select>
          {campos.cliente && <p className="erro-campo">{campos.cliente}</p>}
        </div>
        {escolha === NOVO && (
          <fieldset className="novo-cliente">
            <legend>Novo cliente</legend>
            <Campo rotulo="Nome do cliente" value={cNome} onChange={(e) => setCNome(e.target.value)} erro={campos.clienteNome} />
            <Campo
              rotulo="E-mail (opcional)"
              type="email"
              value={cEmail}
              onChange={(e) => setCEmail(e.target.value)}
              erro={campos.clienteEmail}
            />
            <Campo
              rotulo="Telefone (opcional)"
              type="tel"
              value={cTelefone}
              onChange={(e) => setCTelefone(e.target.value)}
              erro={campos.clienteTelefone}
            />
          </fieldset>
        )}
        {erro && (
          <p role="alert" className="erro-form">
            {erro}
          </p>
        )}
        <div className="acoes">
          <button type="submit" className="botao" disabled={enviando}>
            Criar projeto
          </button>
          <button type="button" className="botao-claro" onClick={aoCancelar}>
            Cancelar
          </button>
        </div>
      </form>
    </section>
  )
}

function ListaProjetos({ projetos }: { projetos: Projeto[] }) {
  return (
    <ul className="cartoes">
      {projetos.map((p) => (
        <li key={p.id} className="cartao-projeto">
          <Link to={`/projetos/${p.id}`} className="cartao-link">
            <Planta projeto={p} />
            <span className="cartao-corpo">
              <strong className="cartao-nome">{p.nome}</strong>
              <span className="secundario">
                {p.tipo ? `${p.tipo}, ` : ''}
                {area(p.areaM2)}
              </span>
              <span className="cartao-dados">
                <strong>{ROTULO_ETAPA[p.etapa]}</strong>
                <span className={vencido(p) ? 'vencido' : undefined}>
                  {marcoTexto(p)}
                  {vencido(p) && ' (vencido)'}
                </span>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function Projetos() {
  const [projetos, setProjetos] = useState<Projeto[]>([])
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [carregando, setCarregando] = useState(true)
  const [falhou, setFalhou] = useState(false)
  const [formAberto, setFormAberto] = useState(false)
  const [verArquivados, setVerArquivados] = useState(false)
  const [arquivados, setArquivados] = useState<Projeto[]>([])
  const [carregandoArq, setCarregandoArq] = useState(false)
  const [falhouArq, setFalhouArq] = useState(false)

  const carregar = useCallback(async () => {
    const [p, c] = await Promise.all([chamar('/api/projetos'), chamar('/api/clientes')])
    if (p.status === 200 && c.status === 200) {
      setProjetos(p.corpo)
      setClientes(c.corpo)
      setFalhou(false)
    } else setFalhou(true)
    setCarregando(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar()
  }, [carregar])

  async function abrirArquivados() {
    setVerArquivados(true)
    setCarregandoArq(true)
    setFalhouArq(false)
    const r = await chamar('/api/projetos?arquivados=true')
    if (r.status === 200) setArquivados(r.corpo)
    else setFalhouArq(true)
    setCarregandoArq(false)
  }

  if (verArquivados)
    return (
      <>
        <div className="titulo-linha">
          <h1>Projetos arquivados</h1>
        </div>
        <div className="links-lista">
          <button type="button" className="botao-texto" onClick={() => setVerArquivados(false)}>
            Voltar à lista
          </button>
        </div>
        {carregandoArq && <p role="status">Carregando...</p>}
        {falhouArq && <p role="alert">{MSG_ERRO_GERAL}</p>}
        {!carregandoArq && !falhouArq && arquivados.length === 0 && (
          <p className="secundario">Nenhum projeto arquivado.</p>
        )}
        {!carregandoArq && !falhouArq && arquivados.length > 0 && <ListaProjetos projetos={arquivados} />}
      </>
    )

  return (
    <>
      <div className="titulo-linha">
        <h1>Projetos</h1>
        {!formAberto && !carregando && !falhou && (
          <button type="button" className="botao" onClick={() => setFormAberto(true)}>
            Novo projeto
          </button>
        )}
      </div>

      {!carregando && !falhou && (
        <div className="links-lista">
          <button type="button" className="botao-texto" onClick={abrirArquivados}>
            Arquivados
          </button>
          <Link to="/clientes" className="botao-texto">
            Clientes
          </Link>
        </div>
      )}

      {carregando && <p role="status">Carregando...</p>}
      {falhou && <p role="alert">{MSG_ERRO_GERAL}</p>}

      {formAberto && <NovoProjeto clientes={clientes} aoCancelar={() => setFormAberto(false)} />}

      {!carregando && !falhou && projetos.length === 0 && <p className="secundario">Nenhum projeto ainda</p>}

      {!carregando && !falhou && projetos.length > 0 && <ListaProjetos projetos={projetos} />}
    </>
  )
}
