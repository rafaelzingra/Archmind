import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type DragEvent,
} from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { chamar, MSG_ERRO_GERAL } from "../api";
import {
  dataValida,
  diasDaSemana,
  nomeDoDia,
  ROTULO_TIPO,
  segundaDe,
  somarDias,
  tituloDaSemana,
  type Compromisso,
  type Prazo,
} from "./semana";
import { hojeISO } from "./etapas";

const CONSULTA_ARRASTAR = "(min-width: 1024px)";

function useComputador(): boolean {
  return useSyncExternalStore(
    (aviso) => {
      const m = window.matchMedia(CONSULTA_ARRASTAR);
      m.addEventListener("change", aviso);
      return () => m.removeEventListener("change", aviso);
    },
    () => window.matchMedia(CONSULTA_ARRASTAR).matches,
  );
}

function porHorario(a: Compromisso, b: Compromisso) {
  return a.inicio.localeCompare(b.inicio) || a.titulo.localeCompare(b.titulo);
}

export default function Agenda() {
  const [params, setParams] = useSearchParams();
  const navegar = useNavigate();
  const hoje = hojeISO();
  const pedida = params.get("semana");
  const segunda = segundaDe(dataValida(pedida) ? pedida : hoje);
  const dias = diasDaSemana(segunda);
  const computador = useComputador();

  const [compromissos, setCompromissos] = useState<Compromisso[]>([]);
  const [prazos, setPrazos] = useState<Prazo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [falhou, setFalhou] = useState(false);
  const [erroMover, setErroMover] = useState("");
  const [sobre, setSobre] = useState("");

  const carregar = useCallback(async () => {
    setCarregando(true);
    const r = await chamar(
      `/api/agenda?de=${segunda}&ate=${somarDias(segunda, 6)}`,
    );
    if (r.status === 200) {
      setCompromissos(r.corpo.compromissos);
      setPrazos(r.corpo.prazos);
      setFalhou(false);
    } else setFalhou(true);
    setCarregando(false);
  }, [segunda]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, [carregar]);

  function irPara(s: string) {
    setErroMover("");
    setParams({ semana: s });
  }

  async function soltar(e: DragEvent, dia: string) {
    e.preventDefault();
    setSobre("");
    const id = e.dataTransfer.getData("text/plain");
    const c = compromissos.find((x) => x.id === id);
    if (!c || c.dia === dia) return;
    setErroMover("");
    const r = await chamar(`/api/compromissos/${c.id}/dia`, "PATCH", { dia });
    if (r.status === 200)
      setCompromissos((lista) =>
        lista.map((x) => (x.id === c.id ? r.corpo : x)),
      );
    else if (r.status === 404) {
      setErroMover("Compromisso não encontrado");
      carregar();
    } else setErroMover(MSG_ERRO_GERAL);
  }

  const vazia =
    !carregando && !falhou && compromissos.length === 0 && prazos.length === 0;

  return (
    <div className="agenda">
      <div className="titulo-linha">
        <h1>{tituloDaSemana(segunda)}</h1>
        <button
          type="button"
          className="botao"
          onClick={() =>
            navegar(
              `/agenda/compromissos/novo?dia=${dias.includes(hoje) ? hoje : segunda}`,
            )
          }
        >
          Novo compromisso
        </button>
      </div>

      <div className="barra-semana">
        <button
          type="button"
          className="botao-claro"
          onClick={() => irPara(somarDias(segunda, -7))}
        >
          Semana anterior
        </button>
        <button
          type="button"
          className="botao-claro"
          onClick={() => irPara(segundaDe(hoje))}
        >
          Hoje
        </button>
        <button
          type="button"
          className="botao-claro"
          onClick={() => irPara(somarDias(segunda, 7))}
        >
          Próxima semana
        </button>
        {computador && (
          <span className="secundario dica-arrastar">
            Arraste um compromisso para mudar o dia
          </span>
        )}
      </div>

      {carregando && <p role="status">Carregando...</p>}
      {falhou && <p role="alert">{MSG_ERRO_GERAL}</p>}
      {erroMover && (
        <p role="alert" className="erro-form">
          {erroMover}
        </p>
      )}
      {vazia && <p className="secundario">Nada marcado nesta semana</p>}

      {!falhou && (
        <div className="semana">
          {dias.map((dia) => {
            const itens = compromissos
              .filter((c) => c.dia === dia)
              .sort(porHorario);
            const prazosDoDia = prazos.filter((p) => p.dia === dia);
            return (
              <section
                key={dia}
                className={`dia${dia === hoje ? " dia-hoje" : ""}${sobre === dia ? " dia-sobre" : ""}`}
                aria-label={nomeDoDia(dia)}
                data-dia={dia}
                onDragOver={
                  computador
                    ? (e) => (e.preventDefault(), setSobre(dia))
                    : undefined
                }
                onDragLeave={computador ? () => setSobre("") : undefined}
                onDrop={computador ? (e) => soltar(e, dia) : undefined}
              >
                <h2>
                  {nomeDoDia(dia)}
                  {dia === hoje && " (hoje)"}
                </h2>
                {prazosDoDia.map((p) => (
                  <Link
                    key={p.projetoId}
                    to={`/projetos/${p.projetoId}`}
                    className="item-agenda item-prazo"
                  >
                    <strong>Prazo</strong> <span>{p.projetoNome}</span>
                  </Link>
                ))}
                {itens.map((c) => (
                  <Link
                    key={c.id}
                    to={`/agenda/compromissos/${c.id}`}
                    className="item-agenda item-compromisso"
                    draggable={computador}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", c.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                  >
                    <strong>{c.titulo}</strong>
                    <span>
                      {c.inicio} às {c.fim} · {ROTULO_TIPO[c.tipo]}
                      {c.projeto && ` · ${c.projeto.nome}`}
                    </span>
                  </Link>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
