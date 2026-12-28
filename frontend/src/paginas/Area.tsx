import { podeAbrir, type Area as AreaDef } from '../areas'
import { useSessao } from '../sessao'
import Equipe from './Equipe'
import Projetos from './Projetos'

export default function Area({ area }: { area: AreaDef }) {
  const { estado } = useSessao()
  if (estado.fase !== 'logado') return null
  if (!podeAbrir(area, estado.usuario.papel)) {
    return <h1>Você não tem acesso a esta área</h1>
  }
  if (area.caminho === '/equipe') return <Equipe />
  if (area.caminho === '/projetos') return <Projetos />
  return (
    <>
      <h1>{area.titulo}</h1>
      <p className="secundario">Em breve</p>
    </>
  )
}
