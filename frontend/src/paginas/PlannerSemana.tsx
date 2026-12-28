import { hojeISO } from './etapas'
import type { Acoes } from './Tarefas'
import { atrasada, diaCurto, somarDias, type Tarefa } from './dadosTarefas'

export default function PlannerSemana({
  tarefas,
  semana,
  aoTrocarSemana,
  acoes,
}: {
  tarefas: Tarefa[]
  semana: string
  aoTrocarSemana: (segunda: string) => void
  acoes: Acoes
}) {
  const hoje = hojeISO()
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(semana, i))
  const colunas: { chave: string; dia: string | null; titulo: string }[] = [
    ...dias.map((d) => ({ chave: d, dia: d, titulo: diaCurto(d) })),
    { chave: 'sem-dia', dia: null, titulo: 'Sem dia' },
  ]

  return (
    <section aria-label="Planner da semana">
      <div className="navegar-semana">
        <button type="button" className="botao-claro" onClick={() => aoTrocarSemana(somarDias(semana, -7))}>
          Semana anterior
        </button>
        <button type="button" className="botao-claro" onClick={() => aoTrocarSemana(hoje)}>
          Hoje
        </button>
        <button type="button" className="botao-claro" onClick={() => aoTrocarSemana(somarDias(semana, 7))}>
          Próxima semana
        </button>
      </div>
      <div className="planner">
        {colunas.map((c) => {
          const doDia = tarefas.filter((t) => t.dia === c.dia)
          return (
            <section
              key={c.chave}
              className={c.dia === hoje ? 'coluna coluna-hoje' : 'coluna'}
              aria-label={c.titulo}
              aria-current={c.dia === hoje ? 'date' : undefined}
            >
              <h2>{c.titulo}</h2>
              {doDia.length === 0 && <p className="secundario">Nenhuma tarefa</p>}
              {doDia.map((t) => (
                <article key={t.id} className={atrasada(t) ? 'cartao-tarefa atrasada' : 'cartao-tarefa'}>
                  <label className="cartao-tarefa-topo">
                    <input
                      type="checkbox"
                      checked={t.concluida}
                      onChange={() => acoes.alternar(t)}
                      aria-label={`Concluir ${t.titulo}`}
                    />
                    <strong className={t.concluida ? 'riscado' : undefined}>{t.titulo}</strong>
                  </label>
                  <span className="secundario">{t.projeto?.nome ?? 'Escritório'}</span>
                  {atrasada(t) && <span className="vencido">Atrasada</span>}
                  <select
                    aria-label={`Dia de ${t.titulo}`}
                    value={t.dia !== null && dias.includes(t.dia) ? t.dia : (t.dia ?? '')}
                    onChange={(e) => acoes.mover(t, e.target.value || null)}
                  >
                    {t.dia !== null && !dias.includes(t.dia) && <option value={t.dia}>{diaCurto(t.dia)}</option>}
                    {dias.map((d) => (
                      <option key={d} value={d}>
                        {diaCurto(d).split(',')[0]}
                      </option>
                    ))}
                    <option value="">Sem dia</option>
                  </select>
                  <button type="button" className="botao-claro botao-excluir" onClick={() => acoes.excluir(t)} aria-label={`Excluir ${t.titulo}`}>
                    Excluir
                  </button>
                </article>
              ))}
            </section>
          )
        })}
      </div>
    </section>
  )
}
