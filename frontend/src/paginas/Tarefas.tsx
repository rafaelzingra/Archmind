import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { chamar, errosDeCampo, MSG_ERRO_GERAL } from '../api'
import { hojeISO } from './etapas'
import Campo from './Campo'
import PlannerSemana from './PlannerSemana'
import {
  atrasada,
  GRUPOS,
  grupoDe,
  ordenar,
  rotuloAbertas,
  segundaDe,
  semanaValida,
  type Tarefa,
} from './dadosTarefas'

type Projeto = { id: string; nome: string }

export type Acoes = {
  alternar: (t: Tarefa) => void
  mover: (t: Tarefa, dia: string | null) => void
  excluir: (t: Tarefa) => void
}

export function Linha({ t, acoes }: { t: Tarefa; acoes: Acoes }) {
  return (
    <li className="tarefa">
      <label className="tarefa-marca">
        <input type="checkbox" checked={t.concluida} onChange={() => acoes.alternar(t)} aria-label={`Concluir ${t.titulo}`} />
      </label>
      <span className="tarefa-texto">
        <strong className={t.concluida ? 'riscado' : undefined}>{t.titulo}</strong>
        <span className="secundario">{t.projeto?.nome ?? 'Escritório'}</span>
        {atrasada(t) && <span className="vencido">Atrasada</span>}
      </span>
      <button type="button" className="botao-claro botao-excluir" onClick={() => acoes.excluir(t)} aria-label={`Excluir ${t.titulo}`}>
        Excluir
      </button>
    </li>
  )
}

function NovaTarefa({
  projetos,
  aoCriar,
  aoCancelar,
}: {
  projetos: Projeto[]
  aoCriar: (t: Tarefa) => void
  aoCancelar: () => void
}) {
  const [titulo, setTitulo] = useState('')
  const [projetoId, setProjetoId] = useState('')
  const [dia, setDia] = useState('')
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setCampos({})
    setErro('')
    setEnviando(true)
    const r = await chamar('/api/tarefas', 'POST', {
      titulo,
      projetoId: projetoId || null,
      dia: dia || null,
    })
    setEnviando(false)
    if (r.status === 201) aoCriar(r.corpo)
    else if (r.status === 400) setCampos(errosDeCampo(r))
    else if (r.status === 404) setCampos({ projetoId: 'Escolha um projeto válido' })
    else setErro(MSG_ERRO_GERAL)
  }

  return (
    <section className="bloco" aria-labelledby="t-nova">
      <h2 id="t-nova">Nova tarefa</h2>
      <form onSubmit={enviar} noValidate>
        <Campo rotulo="Título" value={titulo} onChange={(e) => setTitulo(e.target.value)} erro={campos.titulo} />
        <div className="linha-campos">
          <div className="campo">
            <label htmlFor="nova-projeto">Projeto (opcional)</label>
            <select id="nova-projeto" value={projetoId} onChange={(e) => setProjetoId(e.target.value)}>
              <option value="">Escritório (sem projeto)</option>
              {projetos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
            {campos.projetoId && <p className="erro-campo">{campos.projetoId}</p>}
          </div>
          <Campo rotulo="Dia (opcional)" type="date" value={dia} onChange={(e) => setDia(e.target.value)} erro={campos.dia} />
        </div>
        {erro && (
          <p role="alert" className="erro-form">
            {erro}
          </p>
        )}
        <div className="acoes">
          <button type="submit" className="botao" disabled={enviando}>
            Criar tarefa
          </button>
          <button type="button" className="botao-claro" onClick={aoCancelar}>
            Cancelar
          </button>
        </div>
      </form>
    </section>
  )
}

export default function Tarefas() {
  const [params, setParams] = useSearchParams()
  const visao = params.get('visao') === 'planner' ? 'planner' : 'lista'
  const semanaParam = params.get('semana')
  const semana = semanaValida(semanaParam) ? segundaDe(semanaParam) : segundaDe(hojeISO())

  const [tarefas, setTarefas] = useState<Tarefa[]>([])
  const [projetos, setProjetos] = useState<Projeto[]>([])
  const [carregando, setCarregando] = useState(true)
  const [falhou, setFalhou] = useState(false)
  const [aviso, setAviso] = useState('')
  const [formAberto, setFormAberto] = useState(false)
  const [titulo, setTitulo] = useState('')
  const [erroTitulo, setErroTitulo] = useState('')
  const [erroRapido, setErroRapido] = useState('')
  const [adicionando, setAdicionando] = useState(false)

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

  async function abrirForm() {
    setFormAberto(true)
    const r = await chamar('/api/projetos')
    if (r.status === 200) setProjetos(r.corpo)
  }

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
    excluir: async (t) => {
      if (!window.confirm(`Excluir a tarefa "${t.titulo}"?`)) return
      setAviso('')
      const r = await chamar(`/api/tarefas/${t.id}`, 'DELETE')
      if (r.status === 204) setTarefas((ts) => ts.filter((x) => x.id !== t.id))
      else await aposFalha(r.status)
    },
  }

  const abertas = tarefas.filter((t) => !t.concluida).length
  const pronto = !carregando && !falhou

  return (
    <>
      <div className="titulo-linha">
        <h1>{pronto ? rotuloAbertas(abertas) : 'Tarefas'}</h1>
        <div className="alternador" role="group" aria-label="Visão">
          <button type="button" aria-pressed={visao === 'lista'} onClick={() => trocarVisao('lista')}>
            Lista
          </button>
          <button type="button" aria-pressed={visao === 'planner'} onClick={() => trocarVisao('planner')}>
            Planner da semana
          </button>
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
          <form className="adicionar-rapido" onSubmit={adicionarRapido} noValidate>
            <div className="campo">
              <input
                aria-label="Nova tarefa para hoje"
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
            {!formAberto && (
              <button type="button" className="botao" onClick={abrirForm}>
                Novo
              </button>
            )}
          </form>
          {erroRapido && (
            <p role="alert" className="erro-form">
              {erroRapido}
            </p>
          )}

          {formAberto && (
            <NovaTarefa
              projetos={projetos}
              aoCancelar={() => setFormAberto(false)}
              aoCriar={(t) => {
                setTarefas((ts) => ordenar([...ts, t]))
                setFormAberto(false)
              }}
            />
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

          {visao === 'planner' && <PlannerSemana tarefas={tarefas} semana={semana} aoTrocarSemana={irParaSemana} acoes={acoes} />}
        </>
      )}
    </>
  )
}
