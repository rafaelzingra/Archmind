import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { areas } from './areas'
import { SessaoProvider } from './sessao'
import Agenda from './paginas/Agenda'
import Area from './paginas/Area'
import Clientes from './paginas/Clientes'
import Compromisso from './paginas/Compromisso'
import CriarConta from './paginas/CriarConta'
import Convite from './paginas/Convite'
import Cotacoes from './paginas/Cotacoes'
import Entrar from './paginas/Entrar'
import Estudio from './paginas/Estudio'
import Estado from './paginas/Estado'
import Layout from './paginas/Layout'
import Painel from './paginas/Painel'
import Projeto from './paginas/Projeto'
import Trabalho from './paginas/Trabalho'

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
            <Route index element={<Navigate to="/painel" replace />} />
            {areas
              .filter((a) => a.caminho !== '/painel' && a.caminho !== '/agenda' && a.caminho !== '/cotacoes' && a.caminho !== '/estudio')
              .map((a) => (
                <Route key={a.caminho} path={a.caminho} element={<Area area={a} />} />
              ))}
            <Route path="/painel" element={<Painel />} />
            <Route path="/agenda" element={<Agenda />} />
            <Route path="/cotacoes" element={<Cotacoes />} />
            <Route path="/cotacoes/:id" element={<Cotacoes />} />
            <Route path="/agenda/compromissos/:id" element={<Compromisso />} />
            <Route path="/estudio" element={<Estudio />} />
            <Route path="/estudio/:id" element={<Trabalho />} />
            <Route path="/projetos/:id" element={<Projeto />} />
            <Route path="/clientes" element={<Clientes />} />
            <Route path="*" element={<Navigate to="/painel" replace />} />
          </Route>
        </Routes>
      </SessaoProvider>
    </BrowserRouter>
  )
}
