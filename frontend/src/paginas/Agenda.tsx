import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type DragEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useNovo } from './abrirNovo'
import { chamar, MSG_ERRO_GERAL } from '../api'
import {
  dataValida,
  diasVisiveis,
  horasDaGrade,
  nomeDoDia,
  posicionar,
  rotuloDiaMinusculo,
  ROTULO_TIPO,
  segundaDe,
  somarDias,
  textoDoOrcamento,
  textoDoPrazo,
  tituloDaSemana,
  type Compromisso,
  type Orcamento,
  type Prazo,
} from './semana'
import { hojeISO } from './etapas'
import { dizer } from './Recado'
import JanelaCompromisso from './JanelaCompromisso'

const CONSULTA_ARRASTAR = '(min-width: 1024px)'

function useComputador(): boolean {
  return useSyncExternalStore(
    (aviso) => {
      const m = window.matchMedia(CONSULTA_ARRASTAR)
      m.addEventListener('change', aviso)
      return () => m.removeEventListener('change', aviso)
    },
    () => window.matchMedia(CONSULTA_ARRASTAR).matches,
  )
}

function porHorario(a: Compromisso, b: Compromisso) {
  return a.inicio.localeCompare(b.inicio) || a.titulo.localeCompare(b.titulo)
}

export default function Agenda() {
  const { abrir: abrirNovo } = useNovo()
  const [params, setParams] = useSearchParams()
  const hoje = hojeISO()
  const pedida = params.get('semana')
  const segunda = segundaDe(dataValida(pedida) ? pedida : hoje)
  const computador = useComputador()

  const [compromissos, setCompromissos] = useState<Compromisso[]>([])
  const [prazos, setPrazos] = useState<Prazo[]>([])
  const [orcamentos, setOrcamentos] = useState<Orcamento[]>([])
  const [carregando, setCarregando] = useState(true)
  const [falhou, setFalhou] = useState(false)
  const [erroMover, setErroMover] = useState('')
  const [sobre, setSobre] = useState('')
  const [aberto, setAberto] = useState<string | null>(null)

  const semanaAtual = useRef(segunda)

  const carregar = useCallback(async () => {
    setCarregando(true)
    const r = await chamar(`/api/agenda?de=${segunda}&ate=${somarDias(segunda, 6)}`)
    if (semanaAtual.current !== segunda) return // resposta de semana que já não é a atual
    if (r.status === 200) {
      setCompromissos(r.corpo.compromissos)
      setPrazos(r.corpo.prazos)
      setOrcamentos(r.corpo.orcamentos ?? [])
      setFalhou(false)
    } else setFalhou(true)
    setCarregando(false)
  }, [segunda])

  useEffect(() => {
    semanaAtual.current = segunda
  }, [segunda])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar()
  }, [carregar])

  function irPara(s: string) {
    setErroMover('')
    setParams({ semana: s })
  }

  function soltar(e: DragEvent, dia: string) {
    e.preventDefault()
    setSobre('')
    const c = compromissos.find((x) => x.id === e.dataTransfer.getData('text/plain'))
    if (c) mover(c, dia)
  }

  async function mover(c: Compromisso, dia: string) {
    if (c.dia === dia) return
    setErroMover('')
    const r = await chamar(`/api/compromissos/${c.id}/dia`, 'PATCH', { dia })
    if (r.status === 200) {
      setCompromissos((lista) => lista.map((x) => (x.id === c.id ? r.corpo : x)))
      dizer(`${c.titulo} agora é ${rotuloDiaMinusculo(dia)}`)
    } else if (r.status === 404) {
      setErroMover('Compromisso não encontrado')
      carregar()
    } else setErroMover(MSG_ERRO_GERAL)
  }

  const dias = diasVisiveis(segunda, compromissos, prazos, orcamentos)
  const horas = horasDaGrade(compromissos)
  const abertoC = compromissos.find((c) => c.id === aberto)
  const vazia = !carregando && !falhou && compromissos.length === 0 && prazos.length === 0 && orcamentos.length === 0

  return (
    <div className="agenda">
      <div className="titulo-linha titulo-semana">
        <h1>{tituloDaSemana(segunda)}</h1>
        <div className="troca-semana">
          <button type="button" className="botao-discreto" onClick={() => irPara(somarDias(segunda, -7))}>
            Anterior
          </button>
          <button type="button" className="botao-discreto" onClick={() => irPara(segundaDe(hoje))}>
            Hoje
          </button>
          <button type="button" className="botao-discreto" onClick={() => irPara(somarDias(segunda, 7))}>
            Próxima
          </button>
        </div>
        {computador && <span className="secundario dica-arrastar">Arraste um compromisso para mudar o dia</span>}
        <button type="button" className="botao-claro" onClick={() => abrirNovo('COMPROMISSO')}>
          Novo compromisso
        </button>
      </div>

      {carregando && <p role="status">Carregando...</p>}
      {falhou && <p role="alert">{MSG_ERRO_GERAL}</p>}
      {erroMover && (
        <p role="alert" className="erro-form">
          {erroMover}
        </p>
      )}
      {vazia && <p className="secundario">Nada marcado nesta semana</p>}

      {!falhou && (
        <div className={computador ? 'semana semana-grade' : 'semana'} style={{ '--dias': dias.length } as CSSProperties}>
          {computador && (
            <div className="horas" aria-hidden="true">
              {horas.map((h) => (
                <span key={h}>{h} h</span>
              ))}
            </div>
          )}
          {dias.map((dia) => {
            const itens = compromissos.filter((c) => c.dia === dia).sort(porHorario)
            const prazosDoDia = prazos.filter((p) => p.dia === dia)
            const orcamentosDoDia = orcamentos.filter((o) => o.dia === dia)
            return (
              <section
                key={dia}
                className={`dia${dia === hoje ? ' dia-hoje' : ''}${sobre === dia ? ' dia-sobre' : ''}`}
                aria-label={nomeDoDia(dia)}
                data-dia={dia}
                onDragOver={computador ? (e) => (e.preventDefault(), setSobre(dia)) : undefined}
                onDragLeave={computador ? () => setSobre('') : undefined}
                onDrop={computador ? (e) => soltar(e, dia) : undefined}
              >
                <div className="dia-topo">
                  <h2>
                    {nomeDoDia(dia)}
                    {dia === hoje && ' (hoje)'}
                  </h2>
                  {prazosDoDia.map((p) => (
                    <Link key={p.projetoId} to={`/projetos/${p.projetoId}`} className="item-agenda item-prazo">
                      <span>
                        <strong>Prazo</strong> {textoDoPrazo(p)}
                      </span>
                    </Link>
                  ))}
                  {orcamentosDoDia.map((o) => (
                    <Link key={o.cotacaoId} to={`/cotacoes/${o.cotacaoId}`} className="item-agenda item-orcamento">
                      <span>
                        <strong>Prazo</strong> {textoDoOrcamento(o)}
                      </span>
                    </Link>
                  ))}
                </div>
                <div className="dia-corpo" style={computador ? { height: horas.length * 60 } : undefined}>
                  {posicionar(itens, horas[0]).map(({ compromisso: c, topo, altura, faixa, faixas }) => {
                    const quando = `${c.inicio} às ${c.fim} · ${ROTULO_TIPO[c.tipo]}`
                    return (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => setAberto(c.id)}
                        className={`item-agenda item-compromisso${c.tipo === 'VISITA' ? ' item-visita' : ''}${altura < 50 ? ' item-curto' : ''}`}
                        title={computador ? `${c.titulo}, ${quando}` : undefined}
                        style={
                          computador
                            ? {
                                top: topo + 1,
                                height: altura - 3,
                                left: `calc(${(100 * faixa) / faixas}% + 3px)`,
                                width: `calc(${100 / faixas}% - 6px)`,
                              }
                            : undefined
                        }
                        draggable={computador}
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', c.id)
                          e.dataTransfer.effectAllowed = 'move'
                        }}
                      >
                        {computador ? (
                          <>
                            <strong>{c.titulo}</strong>
                            <span>{quando}</span>
                          </>
                        ) : (
                          <>
                            <span className="item-hora">{c.inicio}</span>
                            <span className="item-texto">
                              <strong>{c.titulo}</strong>
                              <span className="secundario">{[ROTULO_TIPO[c.tipo], c.local].filter(Boolean).join(', ')}</span>
                            </span>
                          </>
                        )}
                      </button>
                    )
                  })}
                  {!computador && !carregando && itens.length + prazosDoDia.length + orcamentosDoDia.length === 0 && (
                    <p className="dia-livre secundario">Dia livre</p>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      )}
      {abertoC && (
        <JanelaCompromisso
          compromisso={abertoC}
          dias={dias}
          aoFechar={() => setAberto(null)}
          aoMudarDia={(dia) => {
            setAberto(null)
            mover(abertoC, dia)
          }}
        />
      )}
    </div>
  )
}
