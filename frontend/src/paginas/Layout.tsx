import { useState, useSyncExternalStore } from 'react'
import { Navigate, NavLink, Outlet } from 'react-router'
import { areasDe, type Area } from '../areas'
import { useSessao } from '../sessao'
import Sino from './Avisos'
import { useConsultaDoEstudio } from './dadosEstudio'
import Recado from './Recado'
import Verificando from './Verificando'

const CONSULTA = '(min-width: 768px)'
const VAGAS_NA_BARRA = 5

function useComputador(): boolean {
  return useSyncExternalStore(
    (aviso) => {
      const m = window.matchMedia(CONSULTA)
      m.addEventListener('change', aviso)
      return () => m.removeEventListener('change', aviso)
    },
    () => window.matchMedia(CONSULTA).matches,
  )
}

function Icone({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

type Contagem = Record<string, number>

function Item({ area, contagem, aoAbrir }: { area: Area; contagem: Contagem; aoAbrir?: () => void }) {
  const n = contagem[area.caminho] ?? 0
  return (
    <NavLink to={area.caminho} className="item-menu" onClick={aoAbrir}>
      <Icone d={area.icone} />
      <span>{area.titulo}</span>
      {n > 0 && (
        <span className="menu-contagem" aria-label={`${n} esperando você`}>
          {n}
        </span>
      )}
    </NavLink>
  )
}

function BarraDoCelular({ lista, contagem }: { lista: Area[]; contagem: Contagem }) {
  const [aberto, setAberto] = useState(false)
  const aoAbrir = () => setAberto(false)

  const cabe = lista.length <= VAGAS_NA_BARRA
  const visiveis = cabe ? lista : lista.slice(0, VAGAS_NA_BARRA - 1)
  const resto = cabe ? [] : lista.slice(VAGAS_NA_BARRA - 1)

  return (
    <>
      {aberto && (
        <div className="mais-painel" role="dialog" aria-label="Mais áreas">
          {resto.map((a) => (
            <Item key={a.caminho} area={a} contagem={contagem} aoAbrir={aoAbrir} />
          ))}
        </div>
      )}
      <nav className="barra-inferior" aria-label="Principal">
        {visiveis.map((a) => (
          <Item key={a.caminho} area={a} contagem={contagem} aoAbrir={aoAbrir} />
        ))}
        {resto.length > 0 && (
          <button type="button" className="item-menu" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
            <Icone d="M5 12h.01M12 12h.01M19 12h.01" />
            <span>Mais</span>
          </button>
        )}
      </nav>
    </>
  )
}

export default function Layout() {
  const { estado, sair } = useSessao()
  const computador = useComputador()
  const estudio = useConsultaDoEstudio(estado.fase === 'logado')
  const contagem = { '/estudio': estudio.dados?.trabalhos.filter((t) => t.estado === 'PRONTO').length ?? 0 }

  if (estado.fase === 'carregando') return <Verificando />
  if (estado.fase === 'anonimo') {
    return <Navigate to={estado.precisaCriarConta ? '/criar-conta' : '/entrar'} replace />
  }

  const { usuario } = estado
  const lista = areasDe(usuario)

  return (
    <div className={computador ? 'app app-computador' : 'app app-celular'}>
      {computador ? (
        <aside className="menu-lateral">
          <p className="marca">Archmind</p>
          <nav aria-label="Principal">
            {lista.map((a) => (
              <Item key={a.caminho} area={a} contagem={contagem} />
            ))}
          </nav>
          {!usuario.semLogin && (
            <div className="rodape-menu">
              <p className="usuario-nome">{usuario.nome}</p>
              <p className="usuario-escritorio">{usuario.escritorio}</p>
              <button type="button" className="botao-claro" onClick={sair}>
                Sair
              </button>
            </div>
          )}
        </aside>
      ) : (
        <header className="topo-celular">
          <span className="marca">{usuario.semLogin ? 'Archmind' : usuario.escritorio}</span>
          {usuario.papel === 'TITULAR' && <Sino />}
          {!usuario.semLogin && (
            <button type="button" className="botao-claro" onClick={sair}>
              Sair
            </button>
          )}
        </header>
      )}
      <div className="coluna">
        {computador && usuario.papel === 'TITULAR' && (
          <div className="barra-topo">
            <Sino />
          </div>
        )}
        <main className="conteudo">
          <Outlet context={estudio} />
        </main>
      </div>
      {!computador && <BarraDoCelular lista={lista} contagem={contagem} />}
      <Recado />
    </div>
  )
}
