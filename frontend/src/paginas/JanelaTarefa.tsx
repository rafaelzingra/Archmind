import { useState, type FormEvent } from 'react'
import Janela from './Janela'
import { hojeISO } from './etapas'
import { diaExtenso, opcoesDeDia, type Tarefa } from './dadosTarefas'

type Props = {
  tarefa: Tarefa
  erroTitulo: string
  erroGeral: string
  enviando: boolean
  aoSalvar: (titulo: string, dia: string | null) => void
  aoExcluir: () => void
  aoFechar: () => void
}

// Janela da tarefa: título e dia editáveis, projeto só leitura, excluir com confirmação (US3).
export default function JanelaTarefa({ tarefa: t, erroTitulo, erroGeral, enviando, aoSalvar, aoExcluir, aoFechar }: Props) {
  const hoje = hojeISO()
  const [titulo, setTitulo] = useState(t.titulo)
  const [dia, setDia] = useState(t.dia ?? '')
  const [confirmando, setConfirmando] = useState(false)

  function enviar(e: FormEvent) {
    e.preventDefault()
    aoSalvar(titulo, dia || null)
  }

  return (
    <Janela titulo="Tarefa" aoFechar={aoFechar}>
      {confirmando ? (
        <div className="janela-form">
          <p>Excluir a tarefa "{t.titulo}"?</p>
          {erroGeral && (
            <p role="alert" className="erro-form">
              {erroGeral}
            </p>
          )}
          <div className="acoes">
            <button type="button" className="botao" disabled={enviando} onClick={aoExcluir}>
              Excluir
            </button>
            <button type="button" className="botao-claro" autoFocus onClick={() => setConfirmando(false)}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <form className="janela-form" onSubmit={enviar} noValidate>
          <div className="campo">
            <label htmlFor="tarefa-titulo">Título</label>
            <input
              id="tarefa-titulo"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              aria-invalid={erroTitulo ? true : undefined}
            />
            {erroTitulo && <p className="erro-campo">{erroTitulo}</p>}
          </div>
          <div className="campo">
            <label htmlFor="tarefa-dia">Dia</label>
            <select id="tarefa-dia" value={dia} onChange={(e) => setDia(e.target.value)}>
              <option value="">Sem dia</option>
              {opcoesDeDia(t, hoje).map((d) => (
                <option key={d} value={d}>
                  {d === hoje ? `Hoje, ${diaExtenso(d)}` : diaExtenso(d)}
                </option>
              ))}
            </select>
          </div>
          <p className="secundario">Projeto: {t.projeto?.nome ?? 'Escritório'}</p>
          {erroGeral && (
            <p role="alert" className="erro-form">
              {erroGeral}
            </p>
          )}
          <div className="acoes">
            <button type="submit" className="botao" disabled={enviando}>
              Salvar
            </button>
            <button type="button" className="botao-claro" onClick={() => setConfirmando(true)}>
              Excluir tarefa
            </button>
          </div>
        </form>
      )}
    </Janela>
  )
}
