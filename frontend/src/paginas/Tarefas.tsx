import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { chamar, errosDeCampo, MSG_ERRO_GERAL } from '../api'
import { hojeISO } from './etapas'
import JanelaTarefa from './JanelaTarefa'
import PlannerSemana, { NavegarSemana } from './PlannerSemana'
import Salvo from './Salvo'
import { diaDestaque, GRUPOS, grupoDe, ordenar, rotuloAbertas, segundaDe, semanaValida, type Tarefa } from './dadosTarefas'

export type Acoes = {
  alternar: (t: Tarefa) => void
  mover: (t: Tarefa, dia: string | null) => void
  abrir: (t: Tarefa) => void
}

export function Linha({ t, acoes }: { t: Tarefa; acoes: Acoes }) {
  const destaque = diaDestaque(t)
  return (
    <li className="tarefa">
      <label className="tarefa-marca">
        <input type="checkbox" checked={t.concluida} onChange={() => acoes.alternar(t)} aria-label={`Concluir ${t.titulo}`} />
      </label>
      <span className="tarefa-texto">
        <button type="button" className={t.concluida ? 'tarefa-titulo riscado' : 'tarefa-titulo'} onClick={() => acoes.abrir(t)}>
          {t.titulo}
        </button>
        <span className="tarefa-detalhe">
          <span className="secundario">{t.projeto?.nome ?? 'Escritório'}</span>
          {destaque && <span className="vencido">{destaque}</span>}
        </span>
      </span>
    </li>
  )
}

export default function Tarefas() {
  const [params, setParams] = useSearchParams()
  const visao = params.get('visao') === 'planner' ? 'planner' : 'lista'
  const semanaParam = params.get('semana')
  const semana = semanaValida(semanaParam) ? segundaDe(semanaParam) : segundaDe(hojeISO())

  const [tarefas, setTarefas] = useState<Tarefa[]>([])
  const [carregando, setCarregando] = useState(true)
  const [falhou, setFalhou] = useState(false)
  const [aviso, setAviso] = useState('')
  const [titulo, setTitulo] = useState('')
  const [erroTitulo, setErroTitulo] = useState('')
  const [erroRapido, setErroRapido] = useState('')
  const [adicionando, setAdicionando] = useState(false)
  const [aberta, setAberta] = useState<Tarefa | null>(null)
  const [erroJanela, setErroJanela] = useState({ titulo: '', geral: '' })
  const [enviandoJanela, setEnviandoJanela] = useState(false)
  const [salvos, setSalvos] = useState(0)
  const campoRapido = useRef<HTMLInputElement>(null)
  const tituloPagina = useRef<HTMLHeadingElement>(null)
  const devolverFoco = useRef(false)

  const carregar = useCallback(async () => {
    const r = await chamar('/api/tarefas')
    if (r.status === 200) {
      setTarefas(r.corpo)
      setFalhou(false)
    } else setFalhou(true)
    setCarregando(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar()
  }, [carregar])

  function trocarVisao(v: 'lista' | 'planner') {
    const p = new URLSearchParams(params)
    p.set('visao', v)
    if (v === 'lista') p.delete('semana')
    setParams(p, { replace: true })
  }

  function irParaSemana(s: string) {
    const p = new URLSearchParams(params)
    p.set('visao', 'planner')
    if (s === segundaDe(hojeISO())) p.delete('semana')
    else p.set('semana', s)
    setParams(p, { replace: true })
  }

  async function adicionarRapido(e: FormEvent) {
    e.preventDefault()
    setErroTitulo('')
    setErroRapido('')
    setAdicionando(true)
    const r = await chamar('/api/tarefas', 'POST', { titulo, dia: hojeISO() })
    setAdicionando(false)
    if (r.status === 201) {
      setTarefas((ts) => ordenar([...ts, r.corpo]))
      setTitulo('')
    } else if (r.status === 400) setErroTitulo(errosDeCampo(r).titulo ?? 'Informe o título da tarefa (até 200 caracteres)')
    else setErroRapido(MSG_ERRO_GERAL)
  }

  // R6: se o botão que abriu a janela sumiu, o foco vai ao campo da lista ou ao título do planner.
  useEffect(() => {
    if (aberta !== null || !devolverFoco.current) return
    devolverFoco.current = false
    const ativo = document.activeElement
    if (ativo && ativo !== document.body && ativo.isConnected) return
    ;(visao === 'lista' ? campoRapido.current : tituloPagina.current)?.focus()
  }, [aberta, visao])

  function abrir(t: Tarefa) {
    setErroJanela({ titulo: '', geral: '' })
    setAberta(t)
  }

  function fechar() {
    devolverFoco.current = true
    setAberta(null)
  }

  async function aposFalhaDaJanela(status: number, campo?: string) {
    if (status === 400)
      setErroJanela({
        titulo: campo ?? 'Informe o título da tarefa (até 200 caracteres)',
        geral: '',
      })
    else if (status === 404) {
      fechar()
      await aposFalha(404)
    } else setErroJanela({ titulo: '', geral: MSG_ERRO_GERAL })
  }

  async function salvarJanela(t: Tarefa, titulo: string, dia: string | null) {
    setErroJanela({ titulo: '', geral: '' })
    setEnviandoJanela(true)
    const r = await chamar(`/api/tarefas/${t.id}`, 'PATCH', { titulo, dia })
    setEnviandoJanela(false)
    if (r.status === 200) {
      setTarefas((ts) => ordenar(ts.map((x) => (x.id === t.id ? r.corpo : x))))
      setSalvos((n) => n + 1)
      fechar()
    } else await aposFalhaDaJanela(r.status, errosDeCampo(r).titulo)
  }

  async function excluirJanela(t: Tarefa) {
    setErroJanela({ titulo: '', geral: '' })
    setEnviandoJanela(true)
    const r = await chamar(`/api/tarefas/${t.id}`, 'DELETE')
    setEnviandoJanela(false)
    if (r.status === 204) {
      setTarefas((ts) => ts.filter((x) => x.id !== t.id))
      fechar()
    } else await aposFalhaDaJanela(r.status)
  }

  async function aposFalha(status: number) {
    if (status === 404) {
      await carregar()
      setAviso('Tarefa não encontrada')
    } else setAviso(MSG_ERRO_GERAL)
  }

  async function alterar(t: Tarefa, corpo: Record<string, unknown>) {
    setAviso('')
    const r = await chamar(`/api/tarefas/${t.id}`, 'PATCH', corpo)
    if (r.status === 200) setTarefas((ts) => ordenar(ts.map((x) => (x.id === t.id ? r.corpo : x))))
    else await aposFalha(r.status)
  }

  const acoes: Acoes = {
    alternar: (t) => alterar(t, { concluida: !t.concluida }),
    mover: (t, dia) => alterar(t, { dia }),
    abrir,
  }

  const abertas = tarefas.filter((t) => !t.concluida).length
  const pronto = !carregando && !falhou

  return (
    <>
      <div className="titulo-linha">
        <h1 ref={tituloPagina} tabIndex={-1}>
          {pronto ? rotuloAbertas(abertas) : 'Tarefas'}
        </h1>
        <div className="titulo-acoes">
          {pronto && visao === 'planner' && <NavegarSemana semana={semana} aoTrocarSemana={irParaSemana} />}
          <div className="alternador" role="group" aria-label="Visão">
            <button type="button" aria-pressed={visao === 'lista'} onClick={() => trocarVisao('lista')}>
              Lista
            </button>
            <button type="button" aria-pressed={visao === 'planner'} onClick={() => trocarVisao('planner')}>
              Planner da semana
            </button>
          </div>
        </div>
      </div>

      {carregando && <p role="status">Carregando...</p>}
      {falhou && <p role="alert">{MSG_ERRO_GERAL}</p>}
      {aviso && (
        <p role="alert" className="erro-form">
          {aviso}
        </p>
      )}

      {pronto && (
        <>
          {visao === 'lista' && (
            <form className="adicionar-rapido" onSubmit={adicionarRapido} noValidate>
              <div className="campo">
                <input
                  ref={campoRapido}
                  aria-label="Escreva uma tarefa para hoje"
                  placeholder="Escreva uma tarefa para hoje"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  aria-invalid={erroTitulo ? true : undefined}
                />
                {erroTitulo && <p className="erro-campo">{erroTitulo}</p>}
              </div>
              <button type="submit" className="botao-claro" disabled={adicionando}>
                Adicionar
              </button>
            </form>
          )}
          {erroRapido && (
            <p role="alert" className="erro-form">
              {erroRapido}
            </p>
          )}

          {visao === 'lista' && tarefas.length === 0 && <p className="secundario">Nenhuma tarefa ainda</p>}

          {visao === 'lista' &&
            GRUPOS.map((g) => {
              const doGrupo = tarefas.filter((t) => grupoDe(t) === g)
              if (doGrupo.length === 0) return null
              return (
                <section key={g} className="bloco grupo" aria-labelledby={`g-${GRUPOS.indexOf(g)}`}>
                  <h2 id={`g-${GRUPOS.indexOf(g)}`}>{g}</h2>
                  <ul className="lista-tarefas">
                    {doGrupo.map((t) => (
                      <Linha key={t.id} t={t} acoes={acoes} />
                    ))}
                  </ul>
                </section>
              )
            })}

          {visao === 'planner' && <PlannerSemana tarefas={tarefas} semana={semana} acoes={acoes} />}
        </>
      )}

      {aberta && (
        <JanelaTarefa
          key={aberta.id}
          tarefa={aberta}
          erroTitulo={erroJanela.titulo}
          erroGeral={erroJanela.geral}
          enviando={enviandoJanela}
          aoSalvar={(titulo, dia) => salvarJanela(aberta, titulo, dia)}
          aoExcluir={() => excluirJanela(aberta)}
          aoFechar={fechar}
        />
      )}
      <Salvo chave={salvos} />
    </>
  )
}
