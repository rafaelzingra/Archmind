import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { areas } from './areas'
import { SessaoProvider } from './sessao'
import Area from './paginas/Area'
import CriarConta from './paginas/CriarConta'
import Convite from './paginas/Convite'
import Entrar from './paginas/Entrar'
import Estado from './paginas/Estado'
import Layout from './paginas/Layout'
import Projeto from './paginas/Projeto'

export default function App() {
  return (
    <BrowserRouter>
      <SessaoProvider>
        <Routes>
          <Route path="/estado" element={<Estado />} />
          <Route path="/entrar" element={<Entrar />} />
          <Route path="/criar-conta" element={<CriarConta />} />
          <Route path="/convite/:token" element={<Convite />} />
          <Route element={<Layout />}>
            <Route index element={<Navigate to="/projetos" replace />} />
            {areas.map((a) => (
              <Route key={a.caminho} path={a.caminho} element={<Area area={a} />} />
            ))}
            <Route path="/projetos/:id" element={<Projeto />} />
            <Route path="*" element={<Navigate to="/projetos" replace />} />
          </Route>
        </Routes>
      </SessaoProvider>
    </BrowserRouter>
  )
}
