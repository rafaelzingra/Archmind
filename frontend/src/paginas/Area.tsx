import { Navigate } from 'react-router'
import { podeAbrir, type Area as AreaDef } from '../areas'
import { useSessao } from '../sessao'
import Equipe from './Equipe'
import Financeiro from './Financeiro'
import Instagram from './Instagram'
import Projetos from './Projetos'
import Tarefas from './Tarefas'

export default function Area({ area }: { area: AreaDef }) {
  const { estado } = useSessao()
  if (estado.fase !== 'logado') return null
  if (!podeAbrir(area, estado.usuario.papel)) {
    return <h1>Você não tem acesso a esta área</h1>
  }
  if (area.caminho === '/equipe') return estado.usuario.semLogin ? <Navigate to="/painel" replace /> : <Equipe />
  if (area.caminho === '/projetos') return <Projetos />
  if (area.caminho === '/tarefas') return <Tarefas />
  if (area.caminho === '/financeiro') return <Financeiro />
  if (area.caminho === '/instagram') return <Instagram />
  return (
    <>
      <h1>{area.titulo}</h1>
      <p className="secundario">Em breve</p>
    </>
  )
}
