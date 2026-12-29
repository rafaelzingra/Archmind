import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { chamar, errosDeCampo, MSG_ERRO_GERAL, type Resposta } from '../api'
import { areas, podeAbrir } from '../areas'
import { useSessao } from '../sessao'
import { EVENTO_AVISOS } from './pendencias'
import Campo from './Campo'
import JanelaPedido from './JanelaPedido'
import Salvo from './Salvo'
import { dizer } from './Recado'
import { useComputador } from './useComputador'
import {
  A_DEFINIR,
  amanhaISO,
  assuntoDe,
  centavos,
  chegou,
  chegouHa,
  dataCurta,
  ETAPAS_VALOR,
  GRUPOS,
  isoLocal,
  INTERVALO_MS,
  mensagemDe,
  MSG_MUDOU,
  prazoFrase,
  proximoDiaUtil,
  reais,
  POR_CANAL,
  ROTULO_SITUACAO,
  ROTULO_VALOR,
  semResposta,
  somaCentavos,
  urgente,
  type Cotacao,
  type EtapaValor,
  type Situacao,
  type Valores,
} from './pedidos'
import { area as areaTxt, hojeISO } from './etapas'

function avisarSino() {
  window.dispatchEvent(new Event(EVENTO_AVISOS))
}

type Agir = (url: string, metodo: string, corpo?: unknown) => Promise<Resposta>

const MSG_VALOR = 'Informe um valor entre R$ 0,00 e R$ 99.999.999,99'

// ", às 13:00" quando o pedido chegou hoje.
function hora(c: Cotacao): string {
  if (isoLocal(c.criadoEm) !== hojeISO()) return ''
  const d = new Date(c.criadoEm)
  return `, às ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}

function textoDoValor(v: number | null): string {
  return v === null ? '' : reais(v).replace('R$ ', '')
}

function Detalhe({
  c,
  agir,
  aoSubstituir,
  lembrado,
  aoLembrar,
}: {
  c: Cotacao
  agir: Agir
  aoSubstituir: (c: Cotacao) => void
  lembrado: boolean
  aoLembrar: () => void
}) {
  const [dia, setDia] = useState(c.prazoOrcamento ?? proximoDiaUtil(hojeISO()))
  const [textos, setTextos] = useState<Record<EtapaValor, string>>(() => ({
    levantamento: textoDoValor(c.valores?.levantamento ?? null),
    estudo: textoDoValor(c.valores?.estudo ?? null),
    anteprojeto: textoDoValor(c.valores?.anteprojeto ?? null),
    executivo: textoDoValor(c.valores?.executivo ?? null),
  }))
  const [salvos, setSalvos] = useState(0)
  const [confirmaRecusa, setConfirmaRecusa] = useState(false)
  const [mudandoPrazo, setMudandoPrazo] = useState(false)
  const [editando, setEditando] = useState(false)
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const salvando = useRef<Promise<unknown> | null>(null)

  async function rodar(
    url: string,
    metodo: string,
    corpo?: unknown,
    geral = false,
    travar = true, // o salvamento ao sair do campo não trava os botões: o clique que tirou o foco se perderia
  ): Promise<Resposta | null> {
    setErro('')
    if (travar) setOcupado(true)
    const r = await agir(url, metodo, corpo)
    if (travar) setOcupado(false)
    if (r.status === 400) {
      const e = errosDeCampo(r)
      if (geral) setErro(Object.values(e).join('. ') || MSG_ERRO_GERAL)
      else setCampos((antes) => ({ ...antes, ...e }))
    } else if (r.status === 409) setErro(MSG_MUDOU)
    else if (r.status === 404) setErro('Pedido não encontrado')
    else if (r.status !== 200 && r.status !== 201) setErro(MSG_ERRO_GERAL)
    else return r
    return null
  }

  // Converte os quatro campos; marca erro no campo inválido.
  function lerValores(): Valores | null {
    const novos: Record<string, string> = {}
    const v = {} as Valores
    for (const e of ETAPAS_VALOR) {
      const n = centavos(textos[e])
      if (n === null) novos[e] = MSG_VALOR
      else v[e] = textos[e].trim() === '' ? null : n
    }
    setCampos(novos)
    return Object.keys(novos).length > 0 ? null : v
  }

  async function guardarValores(soSeMudou = false): Promise<Cotacao | null | false> {
    const v = lerValores()
    if (!v) return false
    if (soSeMudou && ETAPAS_VALOR.every((e) => v[e] === (c.valores?.[e] ?? null))) return null
    const r = await rodar(`/api/cotacoes/${c.id}/valores`, 'PUT', v, false, !soSeMudou)
    if (!r) return false
    aoSubstituir(r.corpo)
    return r.corpo
  }

  async function aoSair(e: EtapaValor) {
    const n = centavos(textos[e])
    if (n !== null && textos[e].trim() !== '') setTextos((t) => ({ ...t, [e]: textoDoValor(n) }))
    const salvamento = guardarValores(true)
    salvando.current = salvamento
    const salvou = await salvamento
    if (salvou) setSalvos((s) => s + 1)
  }

  async function definirPrazo(e: FormEvent) {
    e.preventDefault()
    setCampos({})
    const r = await rodar(`/api/cotacoes/${c.id}/prazo`, 'PUT', { dia: dia || null })
    if (r) {
      setMudandoPrazo(false)
      aoSubstituir(r.corpo)
      if (dia) dizer('Prazo definido. Aviso marcado para um dia antes')
    }
  }

  async function enviado() {
    setCampos({})
    setOcupado(true)
    await salvando.current // o do campo termina antes, para não chegar depois do envio
    setOcupado(false)
    if (!(await guardarValores())) return
    const r = await rodar(`/api/cotacoes/${c.id}/enviado`, 'POST', undefined, true)
    if (r) {
      aoSubstituir(r.corpo)
      dizer('Orçamento marcado como enviado')
    }
  }

  async function recusar() {
    const r = await rodar(`/api/cotacoes/${c.id}/recusar`, 'POST')
    if (r) aoSubstituir(r.corpo)
  }

  async function aceitar() {
    const r = await rodar(`/api/cotacoes/${c.id}/aceitar`, 'POST', undefined, true)
    if (r) {
      aoSubstituir(r.corpo.cotacao)
      dizer('Projeto criado')
    }
  }

  async function lembrar() {
    const r = await rodar('/api/tarefas', 'POST', {
      titulo: `Retomar contato com ${c.solicitante.nome}`,
      dia: amanhaISO(),
    }, true)
    if (r) {
      aoLembrar()
      const d = new Date()
      d.setDate(d.getDate() + 1)
      dizer(`Tarefa criada para ${d.toLocaleDateString('pt-BR', { weekday: 'long' }).split('-')[0]}`)
    }
  }

  const s = c.solicitante
  const contato = [s.email, s.telefone].filter(Boolean).join(' · ')
  const aberto = c.situacao === 'NOVO' || c.situacao === 'A_ENVIAR' || c.situacao === 'AGUARDANDO'
  const valoresLidos = ETAPAS_VALOR.map((e) => centavos(textos[e]))
  const total = valoresLidos.reduce<number>((t, n) => t + (n ?? 0), 0)
  const valoresOk = valoresLidos.every((n) => n !== null)
  const podeEnviar = valoresOk && total > 0
  const totalEnviado = c.totalCentavos ?? (c.valores ? somaCentavos(c.valores) : 0)
  const enviadoEm = c.enviadoEm ? dataCurta(isoLocal(c.enviadoEm)) : null
  const orcamento =
    totalEnviado > 0 ? (
      <>
        Orçamento de <strong>{reais(totalEnviado)}</strong>
      </>
    ) : (
      'Orçamento'
    )

  return (
    <section className="bloco detalhe-cotacao" aria-label="Detalhe do pedido">
      <div className="detalhe-cabeca">
        <h2>{s.nome}</h2>
        {aberto && (
          <button type="button" className="botao-texto" onClick={() => setEditando(true)}>
            Editar
          </button>
        )}
      </div>
      <p className="secundario">
        {assuntoDe(c)}
        {c.areaM2 !== null && `, ${areaTxt(c.areaM2)}`} · {chegou(c).toLowerCase()}
        {hora(c)}
        {POR_CANAL[c.canal]}
      </p>
      {contato && <p className="secundario">{contato}</p>}
      <p className={mensagemDe(c) === A_DEFINIR ? 'texto-pedido secundario' : 'texto-pedido'}>{mensagemDe(c)}</p>
      <dl className="dados-pedido">
        <div>
          <dt>Área</dt>
          <dd>{c.areaM2 === null ? A_DEFINIR : areaTxt(c.areaM2)}</dd>
        </div>
        <div>
          <dt>Início desejado</dt>
          <dd>{c.inicioDesejado ?? A_DEFINIR}</dd>
        </div>
        <div>
          <dt>Contato preferido</dt>
          <dd>{c.contatoPreferido ?? A_DEFINIR}</dd>
        </div>
      </dl>
      {c.situacao === 'RECUSADO' && (
        <p>
          <span className="etiqueta">{ROTULO_SITUACAO[c.situacao]}</span>
        </p>
      )}

      {c.situacao === 'A_ENVIAR' && c.prazoOrcamento && !mudandoPrazo && (
        <p className="linha-prazo">
          <span className={urgente(c.prazoOrcamento) ? 'vencido' : 'destaque-prazo'}>
            Enviar até {prazoFrase(c.prazoOrcamento)}
          </span>
          <button type="button" className="botao-texto" onClick={() => setMudandoPrazo(true)}>
            Mudar prazo
          </button>
        </p>
      )}
      {(c.situacao === 'NOVO' || mudandoPrazo) && (
        <>
          <form onSubmit={definirPrazo} noValidate className="form-prazo">
            <Campo
              rotulo="Enviar orçamento até"
              type="date"
              value={dia}
              onChange={(e) => setDia(e.target.value)}
              erro={campos.dia}
            />
            <button type="submit" className="botao" disabled={ocupado}>
              Definir prazo
            </button>
          </form>
          {c.situacao === 'NOVO' && <p className="secundario">Você recebe um aviso um dia antes do prazo.</p>}
        </>
      )}

      {c.situacao === 'A_ENVIAR' && (
        <>
          <h3 className="titulo-orcamento">Orçamento</h3>
          <div className="valores-orcamento" role="group" aria-label="Valores do orçamento">
            {ETAPAS_VALOR.map((e) => (
              <Campo
                key={e}
                rotulo={ROTULO_VALOR[e]}
                inputMode="decimal"
                placeholder="0,00"
                value={textos[e]}
                onChange={(ev) => setTextos((t) => ({ ...t, [e]: ev.target.value }))}
                onBlur={() => void aoSair(e)}
                erro={campos[e]}
              />
            ))}
          </div>
          <p className="total-orcamento">
            <span>Total</span> <strong>{reais(total)}</strong>
          </p>
          <div className="acoes">
            <button
              type="button"
              className="botao"
              disabled={ocupado || !podeEnviar}
              aria-describedby={podeEnviar ? undefined : 'dica-enviar'}
              onClick={enviado}
            >
              Marcar como enviado
            </button>
            {!podeEnviar && (
              <span id="dica-enviar" className="secundario">
                Informe ao menos um valor
              </span>
            )}
          </div>
        </>
      )}

      {c.situacao === 'AGUARDANDO' && (
        <>
          <p>
            {orcamento} enviado{enviadoEm && ` em ${enviadoEm}`}.
          </p>
          <DivisaoPorEtapa v={c.valores} />
          <div className="acoes">
            <button type="button" className="botao" disabled={ocupado} onClick={aceitar}>
              Cliente aceitou
            </button>
            <button type="button" className="botao-claro" disabled={ocupado || lembrado} onClick={lembrar}>
              {lembrado ? 'Está nas suas tarefas' : 'Lembrar de retomar contato'}
            </button>
          </div>
        </>
      )}

      {c.situacao === 'ACEITO' && (
        <>
          <p>
            {orcamento} aceito{c.aceitoEm && ` em ${dataCurta(isoLocal(c.aceitoEm))}`}. O projeto já está na lista de
            projetos.
          </p>
          <DivisaoPorEtapa v={c.valores} />
        </>
      )}
      {c.situacao === 'ACEITO' && c.projetoId && (
        <p>
          <Link to={`/projetos/${c.projetoId}`} className="botao-claro botao-link">
            Ver projetos
          </Link>
        </p>
      )}

      {aberto && !confirmaRecusa && (
        <div className="acoes acoes-discretas">
          <button type="button" className="botao-texto" onClick={() => setConfirmaRecusa(true)}>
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
      {editando && (
        <JanelaPedido
          c={c}
          agir={agir}
          aoFechar={() => setEditando(false)}
          aoSalvar={(novo) => {
            aoSubstituir(novo)
            setEditando(false)
            setSalvos((n) => n + 1)
          }}
        />
      )}
      <Salvo chave={salvos} />
    </section>
  )
}

function DivisaoPorEtapa({ v }: { v?: Valores }) {
  const itens = ETAPAS_VALOR.filter((e) => v && v[e] !== null && v[e] !== 0)
  if (!v || itens.length === 0) return null
  return (
    <details className="ver-etapas">
      <summary>Ver por etapa</summary>
      <dl className="divisao-etapas">
        {itens.map((e) => (
          <div key={e}>
            <dt>{ROTULO_VALOR[e]}</dt>
            <dd>{reais(v[e] as number)}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}

function linhaDoGrupo(c: Cotacao): string {
  if (c.situacao === 'NOVO') return chegouHa(c)
  if (c.situacao === 'A_ENVIAR' && c.prazoOrcamento) return `Enviar até ${prazoFrase(c.prazoOrcamento)}`
  if (c.situacao === 'AGUARDANDO') return semResposta(c)
  if (c.situacao === 'ACEITO' && c.aceitoEm) return `Aceito em ${dataCurta(isoLocal(c.aceitoEm))}`
  return ''
}

function Tela() {
  const { id } = useParams()
  const [lista, setLista] = useState<Cotacao[]>([])
  const [carregando, setCarregando] = useState(true)
  const [falhou, setFalhou] = useState(false)
  const [aviso, setAviso] = useState('')
  const [recusadosAbertos, setRecusadosAbertos] = useState(false)
  const [lembrados, setLembrados] = useState<Set<string>>(() => new Set())
  const computador = useComputador()
  const detalhe = useRef<HTMLDivElement>(null)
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

  const porSituacao = (s: Situacao) => lista.filter((c) => c.situacao === s)
  // no computador o detalhe nunca fica vazio: abre no primeiro pedido da lista
  const primeiro = computador
    ? GRUPOS.filter((s) => s !== 'RECUSADO')
        .flatMap(porSituacao)
        .at(0)?.id
    : undefined
  const atual = id ?? primeiro
  const selecionada = lista.find((c) => c.id === atual)
  const idAberto = selecionada?.id

  // no celular o detalhe fica embaixo da lista: leva a pessoa até ele
  useEffect(() => {
    if (id && idAberto && !computador) detalhe.current?.scrollIntoView()
  }, [id, idAberto, computador])

  return (
    <div className="cotacoes">
      <div className="titulo-linha">
        <h1>Cotações e orçamentos</h1>
      </div>

      {carregando && <p role="status">Carregando...</p>}
      {falhou && <p role="alert">{MSG_ERRO_GERAL}</p>}
      {aviso && <p role="status">{aviso}</p>}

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
                      {itens.length === 0 && <li className="grupo-vazio secundario">Nenhum pedido aqui</li>}
                      {itens.map((c) => (
                        <li key={c.id}>
                          <Link
                            to={`/cotacoes/${c.id}`}
                            className={`pedido${c.id === atual ? ' pedido-atual' : ''}`}
                            aria-current={c.id === atual ? 'true' : undefined}
                          >
                            <strong>{c.solicitante.nome}</strong>
                            <span className="secundario">
                              {assuntoDe(c)}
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
          <div className="cotacoes-detalhe" ref={detalhe}>
            {!computador && selecionada && (
              <button type="button" className="botao-texto" onClick={() => window.scrollTo({ top: 0 })}>
                Voltar aos pedidos
              </button>
            )}
            {selecionada ? (
              <Detalhe
                key={selecionada.id}
                c={selecionada}
                agir={agir}
                aoSubstituir={substituir}
                lembrado={lembrados.has(selecionada.id)}
                aoLembrar={() => setLembrados((l) => new Set(l).add(selecionada.id))}
              />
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
