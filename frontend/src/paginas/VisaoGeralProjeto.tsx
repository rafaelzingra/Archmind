import { useCallback, useEffect, useState } from 'react'
import { chamar, MSG_ERRO_GERAL } from '../api'
import { useNovo } from './abrirNovo'
import type { Tarefa } from './dadosTarefas'
import { somarDias } from './dinheiro'
import { hojeISO, type Projeto } from './etapas'
import { ROTULO_TIPO, type Compromisso } from './semana'

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

// "2027-01-13" -> "quarta, 13 de janeiro"
function dataLonga(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  const dia = new Date(Date.UTC(a, m - 1, d)).getUTCDay()
  const texto = `${DIAS[dia]}, ${d} de ${MESES[m - 1]}`
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

type Carga<T> = { fase: 'carregando' } | { fase: 'erro' } | { fase: 'ok'; dados: T }

function Falha({ aoTentar }: { aoTentar: () => void }) {
  return (
    <div className="secao-falha">
      <p role="alert" className="erro-form">
        Não foi possível carregar
      </p>
      <button type="button" className="botao-claro" onClick={aoTentar}>
        Tentar de novo
      </button>
    </div>
  )
}

function Tarefas({ projeto }: { projeto: Projeto }) {
  const { abrir } = useNovo()
  const [carga, setCarga] = useState<Carga<Tarefa[]>>({ fase: 'carregando' })
  const [aviso, setAviso] = useState('')

  const carregar = useCallback(async () => {
    setCarga({ fase: 'carregando' })
    const r = await chamar('/api/tarefas')
    if (r.status === 200 && Array.isArray(r.corpo)) {
      const doProjeto = (r.corpo as Tarefa[]).filter((t) => !t.concluida && t.projeto?.id === projeto.id)
      setCarga({ fase: 'ok', dados: doProjeto })
    } else setCarga({ fase: 'erro' })
  }, [projeto.id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void carregar()
  }, [carregar])

  async function concluir(t: Tarefa) {
    setAviso('')
    const r = await chamar(`/api/tarefas/${encodeURIComponent(t.id)}`, 'PATCH', { concluida: true })
    if (r.status === 200)
      setCarga((c) => (c.fase === 'ok' ? { fase: 'ok', dados: c.dados.filter((x) => x.id !== t.id) } : c))
    else setAviso(MSG_ERRO_GERAL)
  }

  return (
    <section className="bloco secao-projeto" aria-labelledby="t-tarefas">
      <div className="secao-topo">
        <h2 id="t-tarefas">Tarefas</h2>
        <button type="button" className="botao-claro" onClick={() => abrir('TAREFA')}>
          Nova tarefa
        </button>
      </div>
      {carga.fase === 'carregando' && <p role="status">Carregando...</p>}
      {carga.fase === 'erro' && <Falha aoTentar={carregar} />}
      {aviso && (
        <p role="alert" className="erro-form">
          {aviso}
        </p>
      )}
      {carga.fase === 'ok' && carga.dados.length === 0 && <p className="secundario">Nenhuma tarefa aberta</p>}
      {carga.fase === 'ok' && carga.dados.length > 0 && (
        <ul className="linhas-projeto">
          {carga.dados.map((t) => (
            <li key={t.id}>
              <label className="linha-tarefa">
                <input type="checkbox" checked={false} onChange={() => concluir(t)} aria-label={`Concluir ${t.titulo}`} />
                <span>{t.titulo}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Compromissos({ projeto }: { projeto: Projeto }) {
  const [carga, setCarga] = useState<Carga<Compromisso[]>>({ fase: 'carregando' })

  const carregar = useCallback(async () => {
    setCarga({ fase: 'carregando' })
    const hoje = hojeISO()
    const r = await chamar(`/api/agenda?de=${hoje}&ate=${somarDias(hoje, 41)}`)
    if (r.status === 200 && Array.isArray(r.corpo?.compromissos)) {
      const lista = (r.corpo.compromissos as Compromisso[])
        .filter((c) => c.projeto?.id === projeto.id)
        .sort((a, b) => (a.dia + a.inicio).localeCompare(b.dia + b.inicio))
        .slice(0, 5)
      setCarga({ fase: 'ok', dados: lista })
    } else setCarga({ fase: 'erro' })
  }, [projeto.id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void carregar()
  }, [carregar])

  return (
    <section className="bloco secao-projeto" aria-labelledby="t-compromissos">
      <div className="secao-topo">
        <h2 id="t-compromissos">Próximos compromissos</h2>
      </div>
      {carga.fase === 'carregando' && <p role="status">Carregando...</p>}
      {carga.fase === 'erro' && <Falha aoTentar={carregar} />}
      {carga.fase === 'ok' && carga.dados.length === 0 && <p className="secundario">Nenhum compromisso próximo</p>}
      {carga.fase === 'ok' && carga.dados.length > 0 && (
        <ul className="linhas-projeto">
          {carga.dados.map((c) => (
            <li key={c.id}>
              <strong>{c.titulo}</strong>
              <span className="secundario">
                {dataLonga(c.dia)}, {c.inicio.slice(0, 5)} · {c.local || ROTULO_TIPO[c.tipo]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function VisaoGeralProjeto({ projeto }: { projeto: Projeto }) {
  return (
    <>
      <div className="visao-geral">
        <Tarefas projeto={projeto} />
        <Compromissos projeto={projeto} />
      </div>
      <section className="bloco" aria-labelledby="t-cliente">
        <h2 id="t-cliente">Cliente</h2>
        <dl className="dados">
          <dt>Nome</dt>
          <dd>{projeto.cliente.nome}</dd>
          <dt>E-mail</dt>
          <dd>{projeto.cliente.email ?? '—'}</dd>
          <dt>Telefone</dt>
          <dd>{projeto.cliente.telefone ?? '—'}</dd>
        </dl>
      </section>
    </>
  )
}
