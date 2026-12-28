import { Link } from 'react-router'
import Janela from './Janela'
import { dataBR } from './etapas'
import { nomeDoDia, ROTULO_TIPO, type Compromisso } from './semana'

type Props = {
  compromisso: Compromisso
  dias: string[] // dias visíveis da semana
  aoMudarDia: (dia: string) => void
  aoFechar: () => void
}

// Janela do compromisso: dados, "Mudar para outro dia" e atalhos para o projeto e para a edição (R3).
export default function JanelaCompromisso({ compromisso: c, dias, aoMudarDia, aoFechar }: Props) {
  const opcoes = dias.includes(c.dia) ? dias : [...dias, c.dia].sort()
  const detalhe = [ROTULO_TIPO[c.tipo], c.local].filter(Boolean).join(', ')
  return (
    <Janela titulo={c.titulo} aoFechar={aoFechar}>
      <div className="janela-form">
        <p>
          {dataBR(c.dia)}, {c.inicio} às {c.fim}
        </p>
        <p className="secundario">{detalhe}</p>
        <label>
          Mudar para outro dia
          <select
            value=""
            onChange={(e) => {
              if (e.target.value && e.target.value !== c.dia) aoMudarDia(e.target.value)
            }}
          >
            <option value="">Escolha o dia</option>
            {opcoes.map((d) => (
              <option key={d} value={d} disabled={d === c.dia}>
                {nomeDoDia(d)}
                {d === c.dia ? ' (atual)' : ''}
              </option>
            ))}
          </select>
        </label>
        <div className="acoes">
          {c.projeto && (
            <Link to={`/projetos/${c.projeto.id}`} className="botao botao-claro botao-link">
              Abrir {c.projeto.nome}
            </Link>
          )}
          <Link to={`/agenda/compromissos/${c.id}`} className="botao botao-claro botao-link">
            Editar compromisso
          </Link>
        </div>
      </div>
    </Janela>
  )
}
