import { hojeISO } from './etapas'
import type { Acoes } from './Tarefas'
import { diasUteis, diaCurto, nomeDoDia, somarDias, type Tarefa } from './dadosTarefas'

// Troca de semana discreta, ao lado do título da página.
export function NavegarSemana({ semana, aoTrocarSemana }: { semana: string; aoTrocarSemana: (segunda: string) => void }) {
  return (
    <div className="navegar-semana" role="group" aria-label="Semana">
      <button
        type="button"
        className="botao-discreto"
        aria-label="Semana anterior"
        onClick={() => aoTrocarSemana(somarDias(semana, -7))}
      >
        Anterior
      </button>
      <button type="button" className="botao-discreto" onClick={() => aoTrocarSemana(hojeISO())}>
        Hoje
      </button>
      <button
        type="button"
        className="botao-discreto"
        aria-label="Próxima semana"
        onClick={() => aoTrocarSemana(somarDias(semana, 7))}
      >
        Próxima
      </button>
    </div>
  )
}

export default function PlannerSemana({ tarefas, semana, acoes }: { tarefas: Tarefa[]; semana: string; acoes: Acoes }) {
  const hoje = hojeISO()
  const dias = diasUteis(semana)
  const colunas: { chave: string; dia: string | null; titulo: string }[] = [
    ...dias.map((d) => ({ chave: d, dia: d, titulo: diaCurto(d) })),
    { chave: 'sem-dia', dia: null, titulo: 'Sem dia' },
  ]

  return (
    <section aria-label="Planner da semana">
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
                <article key={t.id} className="cartao-tarefa">
                  <div className="cartao-tarefa-topo">
                    <input
                      type="checkbox"
                      checked={t.concluida}
                      onChange={() => acoes.alternar(t)}
                      aria-label={`Concluir ${t.titulo}`}
                    />
                    <button
                      type="button"
                      className={t.concluida ? 'tarefa-titulo riscado' : 'tarefa-titulo'}
                      onClick={() => acoes.abrir(t)}
                    >
                      {t.titulo}
                    </button>
                  </div>
                  <span className="secundario">{t.projeto?.nome ?? 'Escritório'}</span>
                  <select
                    aria-label={`Dia de ${t.titulo}`}
                    value={t.dia ?? ''}
                    onChange={(e) => acoes.mover(t, e.target.value || null)}
                  >
                    {dias.map((d) => (
                      <option key={d} value={d}>
                        {nomeDoDia(d)}
                      </option>
                    ))}
                    <option value="">Sem dia</option>
                  </select>
                </article>
              ))}
            </section>
          )
        })}
      </div>
    </section>
  )
}
