import { useState, useSyncExternalStore } from "react";
import {
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router";
import type { Usuario } from "../api";
import { areaDoCaminho, areasDe, type Area } from "../areas";
import { useSessao } from "../sessao";
import { AbrirNovo } from "./abrirNovo";
import Sino from "./Avisos";
import type { TipoNovo } from "./dadosNovo";
import { useConsultaDoEstudio } from "./dadosEstudio";
import Janela from "./Janela";
import Novo from "./Novo";
import { PendenciasProvider, usePendencias } from "./pendencias";
import Recado from "./Recado";
import Salvo from "./Salvo";
import Verificando from "./Verificando";

const CONSULTA = "(min-width: 768px)";

function useComputador(): boolean {
  return useSyncExternalStore(
    (aviso) => {
      const m = window.matchMedia(CONSULTA);
      m.addEventListener("change", aviso);
      return () => m.removeEventListener("change", aviso);
    },
    () => window.matchMedia(CONSULTA).matches,
  );
}

function Icone({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

type Contagem = Record<string, number>;

function Item({
  area,
  contagem,
  aoAbrir,
}: {
  area: Area;
  contagem: Contagem;
  aoAbrir?: () => void;
}) {
  const contador = contagem[area.caminho] ?? 0;
  return (
    <NavLink to={area.caminho} className="item-menu" onClick={aoAbrir}>
      <Icone d={area.icone} />
      <span>{area.titulo}</span>
      {contador > 0 && (
        <span
          className="item-contador"
          aria-label={
            area.caminho === "/estudio"
              ? `${contador} esperando você`
              : `${contador} pendentes`
          }
        >
          {contador}
        </span>
      )}
    </NavLink>
  );
}

function BarraDoCelular({
  lista,
  contagem,
  usuario,
  sair,
}: {
  lista: Area[];
  contagem: Contagem;
  usuario: Usuario;
  sair: () => void;
}) {
  const [aberto, setAberto] = useState(false);
  const { pathname } = useLocation();
  const aoAbrir = () => setAberto(false);

  const visiveis = lista.filter((a) => a.celular === "barra");
  const resto = lista.filter((a) => a.celular === "mais");
  const contadorMais = resto.reduce(
    (soma, a) => soma + (contagem[a.caminho] ?? 0),
    0,
  );
  const noResto = resto.some(
    (a) => areaDoCaminho(pathname)?.caminho === a.caminho,
  );

  return (
    <>
      {aberto && (
        <Janela titulo="Mais áreas" base aoFechar={aoAbrir}>
          <div className="mais-lista">
          {resto.map((a) => (
            <Item
              key={a.caminho}
              area={a}
              contagem={contagem}
              aoAbrir={aoAbrir}
            />
          ))}
          {!usuario.semLogin && (
            <button type="button" className="item-menu" onClick={sair}>
              <span>Sair</span>
            </button>
          )}
          </div>
        </Janela>
      )}
      <nav className="barra-inferior" aria-label="Principal">
        {visiveis.map((a) => (
          <Item
            key={a.caminho}
            area={a}
            contagem={contagem}
            aoAbrir={aoAbrir}
          />
        ))}
        <button
          type="button"
          className={noResto ? "item-menu active" : "item-menu"}
          aria-expanded={aberto}
          onClick={() => setAberto(!aberto)}
        >
          <Icone d="M5 12h.01M12 12h.01M19 12h.01" />
          <span>Mais</span>
          {contadorMais > 0 && (
            <span className="item-contador">{contadorMais}</span>
          )}
        </button>
      </nav>
    </>
  );
}

function Casca({ usuario }: { usuario: Usuario }) {
  const { sair } = useSessao();
  const computador = useComputador();
  const { pathname } = useLocation();
  const navegar = useNavigate();
  const { recarregar, contadorCotacoes } = usePendencias();
  const [novoAberto, setNovoAberto] = useState(false);
  const [tipoInicial, setTipoInicial] = useState<TipoNovo | undefined>();
  const [versao, setVersao] = useState(0);
  const estudio = useConsultaDoEstudio(true);
  const contagem: Contagem = {
    "/cotacoes": contadorCotacoes ?? 0,
    "/estudio":
      estudio.dados?.trabalhos.filter((t) => t.estado === "PRONTO").length ?? 0,
  };
  const lista = areasDe(usuario);
  const area = areaDoCaminho(pathname);

  function salvou(destino: string) {
    setNovoAberto(false);
    // A tela do item recarrega do servidor, mesmo quando o destino é a tela em que ela já está.
    setVersao((n) => n + 1);
    navegar(destino);
    void recarregar();
  }

  return (
    <div className={computador ? "app app-computador" : "app app-celular"}>
      {computador && (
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
      )}
      <div className="area-coluna">
        <div className="barra-topo">
          <span className="topo-area">{area?.titulo ?? ""}</span>
          <div className="topo-acoes">
            <button
              type="button"
              className="botao botao-novo"
              aria-haspopup="dialog"
              onClick={() => {
                setTipoInicial(undefined);
                setNovoAberto(true);
              }}
            >
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              Novo
            </button>
            <Sino trabalhos={estudio.dados?.trabalhos} />
          </div>
        </div>
        <main className="conteudo">
          <AbrirNovo.Provider
            value={(tipo) => {
              setTipoInicial(tipo);
              setNovoAberto(true);
            }}
          >
            <Outlet key={versao} context={estudio} />
          </AbrirNovo.Provider>
        </main>
      </div>
      {!computador && (
        <BarraDoCelular
          lista={lista}
          contagem={contagem}
          usuario={usuario}
          sair={sair}
        />
      )}
      {novoAberto && (
        <Novo
          tipoInicial={tipoInicial}
          aoFechar={() => setNovoAberto(false)}
          aoSalvar={salvou}
        />
      )}
      <Salvo chave={versao} />
      <Recado />
    </div>
  );
}

export default function Layout() {
  const { estado } = useSessao();

  if (estado.fase === "carregando") return <Verificando />;
  if (estado.fase === "anonimo") {
    return (
      <Navigate
        to={estado.precisaCriarConta ? "/criar-conta" : "/entrar"}
        replace
      />
    );
  }

  const { usuario } = estado;
  return (
    <PendenciasProvider titular={usuario.papel === "TITULAR"}>
      <Casca usuario={usuario} />
    </PendenciasProvider>
  );
}
