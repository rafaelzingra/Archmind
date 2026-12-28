import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { chamar, errosDeCampo, MSG_ERRO_GERAL, type Resposta } from '../api'
import { areas, podeAbrir } from '../areas'
import { numeroBR } from '../numero'
import { useSessao } from '../sessao'
import { EVENTO_AVISOS } from './Avisos'
import Campo from './Campo'
import {
  CANAIS,
  chegou,
  GRUPOS,
  isoLocal,
  INTERVALO_MS,
  MSG_MUDOU,
  ROTULO_CANAL,
  ROTULO_SITUACAO,
  semResposta,
  urgente,
  type Cotacao,
  type Situacao,
} from './pedidos'
import { area as areaTxt, dataBR } from './etapas'

function avisarSino() {
  window.dispatchEvent(new Event(EVENTO_AVISOS))
}

function NovoPedido({ aoCriar, aoCancelar }: { aoCriar: (c: Cotacao) => void; aoCancelar: () => void }) {
  const [v, setV] = useState({
    nome: '',
    email: '',
    telefone: '',
    titulo: '',
    descricao: '',
    area: '',
    inicio: '',
    contato: '',
    canal: '',
    idExterno: '',
  })
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const muda = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value })

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setCampos({})
    setErro('')
    const area = v.area.trim() ? numeroBR(v.area) : null
    if (v.area.trim() && area === null) {
      setCampos({
        areaM2: 'Informe uma área maior que zero, com até 2 casas decimais',
      })
      return
    }
    const corpo = {
      solicitante: { nome: v.nome, email: v.email, telefone: v.telefone },
      titulo: v.titulo,
      descricao: v.descricao,
      areaM2: area,
      inicioDesejado: v.inicio,
      contatoPreferido: v.contato,
      canal: v.canal || null,
      idExterno: v.idExterno,
    }
    setEnviando(true)
    const r = await chamar('/api/cotacoes', 'POST', corpo)
    setEnviando(false)
    if (r.status === 201) aoCriar(r.corpo)
    else if (r.status === 400) setCampos(errosDeCampo(r))
    else if (r.status === 409) setCampos({ idExterno: 'Esse pedido já foi registrado' })
    else setErro(MSG_ERRO_GERAL)
  }

  return (
    <section className="bloco" aria-labelledby="t-novo-pedido">
      <h2 id="t-novo-pedido">Novo pedido</h2>
      <form onSubmit={enviar} noValidate>
        <Campo rotulo="Nome de quem pediu" value={v.nome} onChange={muda('nome')} erro={campos.solicitanteNome} />
        <div className="linha-campos">
          <Campo
            rotulo="E-mail (opcional)"
            type="email"
            value={v.email}
            onChange={muda('email')}
            erro={campos.solicitanteEmail}
          />
          <Campo
            rotulo="Telefone (opcional)"
            type="tel"
            value={v.telefone}
            onChange={muda('telefone')}
            erro={campos.solicitanteTelefone}
          />
        </div>
        <Campo rotulo="Título do pedido" value={v.titulo} onChange={muda('titulo')} erro={campos.titulo} />
        <div className="campo">
          <label htmlFor="pedido-descricao">Descrição (opcional)</label>
          <textarea id="pedido-descricao" rows={3} value={v.descricao} onChange={muda('descricao')} />
          {campos.descricao && <p className="erro-campo">{campos.descricao}</p>}
        </div>
        <div className="linha-campos">
          <Campo
            rotulo="Área em m² (opcional)"
            inputMode="decimal"
            value={v.area}
            onChange={muda('area')}
            erro={campos.areaM2}
          />
          <Campo
            rotulo="Início desejado (opcional)"
            value={v.inicio}
            onChange={muda('inicio')}
            erro={campos.inicioDesejado}
          />
        </div>
        <div className="linha-campos">
          <Campo
            rotulo="Contato preferido (opcional)"
            value={v.contato}
            onChange={muda('contato')}
            erro={campos.contatoPreferido}
          />
          <div className="campo">
            <label htmlFor="pedido-canal">Canal</label>
            <select
              id="pedido-canal"
              value={v.canal}
              onChange={muda('canal')}
              aria-invalid={campos.canal ? true : undefined}
            >
              <option value="">Escolha o canal</option>
              {CANAIS.map((c) => (
                <option key={c} value={c}>
                  {ROTULO_CANAL[c]}
                </option>
              ))}
            </select>
            {campos.canal && <p className="erro-campo">{campos.canal}</p>}
          </div>
        </div>
        <Campo
          rotulo="Identificador externo (opcional)"
          value={v.idExterno}
          onChange={muda('idExterno')}
          erro={campos.idExterno}
        />
        {erro && (
          <p role="alert" className="erro-form">
            {erro}
          </p>
        )}
        <div className="acoes">
          <button type="submit" className="botao" disabled={enviando}>
            Registrar pedido
          </button>
          <button type="button" className="botao-claro" onClick={aoCancelar}>
            Cancelar
          </button>
        </div>
      </form>
    </section>
  )
}

type Agir = (url: string, metodo: string, corpo?: unknown) => Promise<Resposta>

function Detalhe({ c, agir, aoSubstituir }: { c: Cotacao; agir: Agir; aoSubstituir: (c: Cotacao) => void }) {
  const navegar = useNavigate()
  const [dia, setDia] = useState(c.prazoOrcamento ?? '')
  const [confirmaRecusa, setConfirmaRecusa] = useState(false)
  const [aceitando, setAceitando] = useState(false)
  const [prazoProjeto, setPrazoProjeto] = useState('')
  const [areaProjeto, setAreaProjeto] = useState('')
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function rodar(url: string, metodo: string, corpo?: unknown): Promise<Resposta | null> {
    setCampos({})
    setErro('')
    setOcupado(true)
    const r = await agir(url, metodo, corpo)
    setOcupado(false)
    if (r.status === 400) setCampos(errosDeCampo(r))
    else if (r.status === 409) setErro(MSG_MUDOU)
    else if (r.status === 404) setErro('Pedido não encontrado')
    else if (r.status !== 200 && r.status !== 201) setErro(MSG_ERRO_GERAL)
    else return r
    return null
  }

  async function definirPrazo(e: FormEvent) {
    e.preventDefault()
    const r = await rodar(`/api/cotacoes/${c.id}/prazo`, 'PUT', {
      dia: dia || null,
    })
    if (r) aoSubstituir(r.corpo)
  }

  async function enviado() {
    const r = await rodar(`/api/cotacoes/${c.id}/enviado`, 'POST')
    if (r) aoSubstituir(r.corpo)
  }

  async function recusar() {
    const r = await rodar(`/api/cotacoes/${c.id}/recusar`, 'POST')
    if (r) aoSubstituir(r.corpo)
  }

  async function aceitar(e: FormEvent) {
    e.preventDefault()
    const corpo: Record<string, unknown> = { prazo: prazoProjeto || null }
    const faltam: Record<string, string> = {}
    if (!prazoProjeto) faltam.prazo = 'Informe o prazo do projeto'
    if (c.areaM2 === null) {
      const n = numeroBR(areaProjeto)
      if (n === null) faltam.areaM2 = 'Informe a área do projeto'
      else corpo.areaM2 = n
    }
    if (Object.keys(faltam).length > 0) {
      setCampos(faltam)
      return
    }
    const r = await rodar(`/api/cotacoes/${c.id}/aceitar`, 'POST', corpo)
    if (r) {
      aoSubstituir(r.corpo.cotacao)
      navegar(`/projetos/${r.corpo.projeto.id}`)
    }
  }

  const s = c.solicitante
  const contato = [s.email, s.telefone].filter(Boolean).join(' · ')
  const aberto = c.situacao === 'NOVO' || c.situacao === 'A_ENVIAR' || c.situacao === 'AGUARDANDO'

  return (
    <section className="bloco detalhe-cotacao" aria-label="Detalhe do pedido">
      <h2>{s.nome}</h2>
      <p className="secundario">
        {c.titulo} · {chegou(c).toLowerCase()} · {ROTULO_CANAL[c.canal]}
      </p>
      {contato && <p className="secundario">{contato}</p>}
      {c.descricao && <p className="texto-pedido">{c.descricao}</p>}
      <dl className="dados-pedido">
        <div>
          <dt>Área</dt>
          <dd>{c.areaM2 === null ? '-' : areaTxt(c.areaM2)}</dd>
        </div>
        <div>
          <dt>Início desejado</dt>
          <dd>{c.inicioDesejado ?? '-'}</dd>
        </div>
        <div>
          <dt>Contato preferido</dt>
          <dd>{c.contatoPreferido ?? '-'}</dd>
        </div>
      </dl>
      <p>
        <span className="etiqueta">{ROTULO_SITUACAO[c.situacao]}</span>
      </p>

      {(c.situacao === 'NOVO' || c.situacao === 'A_ENVIAR') && (
        <form onSubmit={definirPrazo} noValidate className="form-prazo">
          <Campo
            rotulo="Enviar orçamento até"
            type="date"
            value={dia}
            onChange={(e) => setDia(e.target.value)}
            erro={campos.dia}
          />
          <button type="submit" className="botao" disabled={ocupado}>
            {c.situacao === 'NOVO' ? 'Definir prazo' : 'Redefinir prazo'}
          </button>
        </form>
      )}
      {c.situacao === 'A_ENVIAR' && c.prazoOrcamento && (
        <p className={urgente(c.prazoOrcamento) ? 'vencido' : undefined}>Enviar até {dataBR(c.prazoOrcamento)}</p>
      )}
      {c.situacao === 'A_ENVIAR' && (
        <div className="acoes">
          <button type="button" className="botao" disabled={ocupado} onClick={enviado}>
            Orçamento enviado
          </button>
        </div>
      )}
      {c.situacao === 'AGUARDANDO' && (
        <>
          <p>{semResposta(c)}</p>
          {!aceitando && (
            <div className="acoes">
              <button type="button" className="botao" onClick={() => setAceitando(true)}>
                Aceitar
              </button>
            </div>
          )}
        </>
      )}
      {c.situacao === 'AGUARDANDO' && aceitando && (
        <form onSubmit={aceitar} noValidate className="form-aceite">
          <Campo
            rotulo="Prazo do projeto"
            type="date"
            value={prazoProjeto}
            onChange={(e) => setPrazoProjeto(e.target.value)}
            erro={campos.prazo}
          />
          {c.areaM2 === null && (
            <Campo
              rotulo="Área do projeto (m²)"
              inputMode="decimal"
              value={areaProjeto}
              onChange={(e) => setAreaProjeto(e.target.value)}
              erro={campos.areaM2}
            />
          )}
          <div className="acoes">
            <button type="submit" className="botao" disabled={ocupado}>
              Confirmar aceite
            </button>
            <button type="button" className="botao-claro" onClick={() => setAceitando(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
      {c.situacao === 'ACEITO' && (
        <p>
          {c.aceitoEm && `Aceito em ${dataBR(isoLocal(c.aceitoEm))}. `}
          {c.projetoId && <Link to={`/projetos/${c.projetoId}`}>Abrir projeto</Link>}
        </p>
      )}

      {aberto && !confirmaRecusa && (
        <div className="acoes">
          <button type="button" className="botao-claro" onClick={() => setConfirmaRecusa(true)}>
            Recusar
          </button>
        </div>
      )}
      {aberto && confirmaRecusa && (
        <div className="acoes">
          <span>Recusar este pedido?</span>
          <button type="button" className="botao" disabled={ocupado} onClick={recusar}>
            Confirmar recusa
          </button>
          <button type="button" className="botao-claro" onClick={() => setConfirmaRecusa(false)}>
            Cancelar
          </button>
        </div>
      )}
      {erro && (
        <p role="alert" className="erro-form">
          {erro}
        </p>
      )}
    </section>
  )
}

function linhaDoGrupo(c: Cotacao): string {
  if (c.situacao === 'NOVO') return chegou(c)
  if (c.situacao === 'A_ENVIAR' && c.prazoOrcamento) return `Enviar até ${dataBR(c.prazoOrcamento)}`
  if (c.situacao === 'AGUARDANDO') return semResposta(c)
  if (c.situacao === 'ACEITO' && c.aceitoEm) return `Aceito em ${dataBR(isoLocal(c.aceitoEm))}`
  return ''
}

function Tela() {
  const { id } = useParams()
  const navegar = useNavigate()
  const [lista, setLista] = useState<Cotacao[]>([])
  const [carregando, setCarregando] = useState(true)
  const [falhou, setFalhou] = useState(false)
  const [formAberto, setFormAberto] = useState(false)
  const [aviso, setAviso] = useState('')
  const [recusadosAbertos, setRecusadosAbertos] = useState(false)
  const sequencia = useRef(0)
  const carregouUma = useRef(false)

  const carregar = useCallback(async () => {
    const minha = ++sequencia.current
    const r = await chamar('/api/cotacoes')
    if (minha !== sequencia.current) return // resposta antiga
    if (r.status === 200) {
      setLista(r.corpo)
      setFalhou(false)
      carregouUma.current = true
    } else if (!carregouUma.current) setFalhou(true) // falha isolada depois da primeira carga é ignorada
    setCarregando(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar()
    const tique = window.setInterval(() => {
      if (!document.hidden) void carregar()
    }, INTERVALO_MS)
    const voltou = () => {
      if (!document.hidden) void carregar()
    }
    document.addEventListener('visibilitychange', voltou)
    return () => {
      window.clearInterval(tique)
      document.removeEventListener('visibilitychange', voltou)
    }
  }, [carregar])

  const substituir = useCallback((c: Cotacao) => {
    sequencia.current++ // descarta consulta em andamento, que pode ser anterior à ação
    setLista((l) => l.map((x) => (x.id === c.id ? c : x)))
    avisarSino()
  }, [])

  const agir: Agir = useCallback(
    async (url, metodo, corpo) => {
      setAviso('')
      const r = await chamar(url, metodo, corpo)
      if (r.status === 409 || r.status === 404) void carregar()
      return r
    },
    [carregar],
  )

  const selecionada = lista.find((c) => c.id === id)
  const porSituacao = (s: Situacao) => lista.filter((c) => c.situacao === s)

  function criado(c: Cotacao) {
    sequencia.current++
    setLista((l) => [c, ...l])
    setFormAberto(false)
    setAviso('Pedido registrado')
    avisarSino()
    navegar(`/cotacoes/${c.id}`)
  }

  return (
    <div className="cotacoes">
      <div className="titulo-linha">
        <h1>Cotações e orçamentos</h1>
        {!formAberto && !carregando && !falhou && (
          <button type="button" className="botao" onClick={() => setFormAberto(true)}>
            Novo
          </button>
        )}
      </div>

      {carregando && <p role="status">Carregando...</p>}
      {falhou && <p role="alert">{MSG_ERRO_GERAL}</p>}
      {aviso && <p role="status">{aviso}</p>}

      {formAberto && <NovoPedido aoCriar={criado} aoCancelar={() => setFormAberto(false)} />}

      {!carregando && !falhou && lista.length === 0 && <p className="secundario">Nenhum pedido ainda</p>}

      {!carregando && !falhou && lista.length > 0 && (
        <div className="cotacoes-colunas">
          <div className="cotacoes-grupos">
            {GRUPOS.map((s) => {
              const itens = porSituacao(s)
              if (s === 'RECUSADO' && itens.length === 0) return null
              const recolhido = s === 'RECUSADO' && !recusadosAbertos
              return (
                <section key={s} className="bloco grupo-cotacao" aria-label={ROTULO_SITUACAO[s]}>
                  <h2>
                    {s === 'RECUSADO' ? (
                      <button
                        type="button"
                        className="grupo-recolher"
                        aria-expanded={!recolhido}
                        onClick={() => setRecusadosAbertos(!recusadosAbertos)}
                      >
                        {ROTULO_SITUACAO[s]}
                      </button>
                    ) : (
                      ROTULO_SITUACAO[s]
                    )}{' '}
                    <span className="secundario contagem-grupo">{itens.length}</span>
                  </h2>
                  {!recolhido && (
                    <ul className="lista-pedidos">
                      {itens.map((c) => (
                        <li key={c.id}>
                          <Link
                            to={`/cotacoes/${c.id}`}
                            className={`pedido${c.id === id ? ' pedido-atual' : ''}`}
                            aria-current={c.id === id ? 'true' : undefined}
                          >
                            <strong>{c.solicitante.nome}</strong>
                            <span className="secundario">
                              {c.titulo}
                              {c.areaM2 !== null && `, ${areaTxt(c.areaM2)}`}
                            </span>
                            <span
                              className={
                                c.situacao === 'A_ENVIAR' && c.prazoOrcamento && urgente(c.prazoOrcamento)
                                  ? 'vencido'
                                  : 'pedido-quando'
                              }
                            >
                              {linhaDoGrupo(c)}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )
            })}
          </div>
          <div className="cotacoes-detalhe">
            {selecionada ? (
              <Detalhe key={selecionada.id} c={selecionada} agir={agir} aoSubstituir={substituir} />
            ) : id ? (
              <p role="alert">Pedido não encontrado</p>
            ) : (
              <p className="secundario">Escolha um pedido para ver os detalhes</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default function Cotacoes() {
  const { estado } = useSessao()
  if (estado.fase !== 'logado') return null
  const def = areas.find((a) => a.caminho === '/cotacoes')!
  if (!podeAbrir(def, estado.usuario.papel)) return <h1>Você não tem acesso a esta área</h1>
  return <Tela />
}
