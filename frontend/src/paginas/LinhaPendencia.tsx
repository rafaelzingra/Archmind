import { Link } from 'react-router'
import type { Item } from './dadosPainel'

// Uma pendência de "Precisa de você": a mesma linha no painel e na lateral do sino.
export default function LinhaPendencia({ item, aoIr }: { item: Item; aoIr?: () => void }) {
  return (
    <li className="painel-item">
      <div className="painel-texto">
        <strong>{item.titulo}</strong>
        <span className="secundario">
          <span className={item.urgente ? 'painel-situacao vencido' : 'painel-situacao'}>{item.situacao}</span>
          {item.detalhe && ` · ${item.detalhe}`}
        </span>
      </div>
      <Link to={item.link} className="botao-claro botao-link" onClick={aoIr}>
        {item.acao}
      </Link>
    </li>
  )
}
