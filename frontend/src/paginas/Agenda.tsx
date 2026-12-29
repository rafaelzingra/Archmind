import { useCallback, useEffect, useRef, useState, type CSSProperties, type DragEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useNovo } from './abrirNovo'
import { chamar, MSG_ERRO_GERAL } from '../api'
import {
  dataValida,
  diasVisiveis,
  horarioSolto,
  horasDaGrade,
  naGrade,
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
import { useComputador } from './useComputador'
import { dizer } from './Recado'
import JanelaCompromisso from './JanelaCompromisso'

type Horario = { inicio: string; fim: string }
// Onde o compromisso cairia se fosse solto agora. Sem horário: só o dia muda.
type Alvo = { dia: string; horario: Horario | null }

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
  const [alvo, setAlvo] = useState<Alvo | null>(null)
  const [aberto, setAberto] = useState<string | null>(null)

  const semanaAtual = useRef(segunda)
  // Compromisso sendo arrastado e a distância do topo dele até o ponto onde foi pego
  const arrastado = useRef<{ compromisso: Compromisso; pega: number } | null>(null)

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

  // Sobre as horas, o horário acompanha o ponteiro; sobre o nome do dia, só o dia muda.
  function alvoDe(e: DragEvent<HTMLElement>, dia: string): Alvo {
    const corpo = e.currentTarget.querySelector('.dia-corpo')
    if (!arrastado.current || !corpo) return { dia, horario: null }
    const { compromisso, pega } = arrastado.current
    const y = e.clientY - corpo.getBoundingClientRect().top
    return { dia, horario: y < 0 ? null : horarioSolto(compromisso, y - pega, horas) }
  }

  function passar(e: DragEvent<HTMLElement>, dia: string) {
    e.preventDefault()
    const novo = alvoDe(e, dia)
    setAlvo((a) => (a?.dia === novo.dia && a.horario?.inicio === novo.horario?.inicio ? a : novo))
  }

  function sair(e: DragEvent<HTMLElement>) {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setAlvo(null)
  }

  function soltar(e: DragEvent<HTMLElement>, dia: string) {
    e.preventDefault()
    const { horario } = alvoDe(e, dia)
    const c = arrastado.current?.compromisso
    arrastado.current = null
    setAlvo(null)
    if (c) mover(c, dia, horario)
  }

  async function mover(c: Compromisso, dia: string, horario: Horario | null = null) {
    const mudouHora = horario !== null && horario.inicio !== c.inicio
    if (c.dia === dia && !mudouHora) return
    setErroMover('')
    const r = await chamar(`/api/compromissos/${c.id}/dia`, 'PATCH', mudouHora ? { dia, ...horario } : { dia })
    if (r.status === 200) {
      setCompromissos((lista) => lista.map((x) => (x.id === c.id ? r.corpo : x)))
      dizer(`${c.titulo} agora é ${[c.dia !== dia && rotuloDiaMinusculo(dia), mudouHora && `às ${horario.inicio}`].filter(Boolean).join(', ')}`)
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
        {computador && <span className="secundario dica-arrastar">Arraste um compromisso para mudar o dia ou o horário</span>}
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
            const previa = alvo?.dia === dia && alvo.horario ? naGrade(alvo.horario, horas[0]) : null
            const orcamentosDoDia = orcamentos.filter((o) => o.dia === dia)
            return (
              <section
                key={dia}
                className={`dia${dia === hoje ? ' dia-hoje' : ''}${alvo?.dia === dia ? ' dia-sobre' : ''}`}
                aria-label={nomeDoDia(dia)}
                data-dia={dia}
                onDragOver={computador ? (e) => passar(e, dia) : undefined}
                onDragLeave={computador ? sair : undefined}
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
                          arrastado.current = { compromisso: c, pega: e.clientY - e.currentTarget.getBoundingClientRect().top }
                        }}
                        onDragEnd={() => {
                          arrastado.current = null
                          setAlvo(null)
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
                  {previa && (
                    <div className="previa-horario" style={{ top: previa.topo + 1, height: previa.altura - 3 }}>
                      {alvo!.horario!.inicio} às {alvo!.horario!.fim}
                    </div>
                  )}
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
