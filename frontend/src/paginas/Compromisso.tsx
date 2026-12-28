import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { chamar, errosDeCampo, MSG_ERRO_GERAL } from "../api";
import Campo from "./Campo";
import {
  dataValida,
  ROTULO_TIPO,
  segundaDe,
  TIPOS,
  type Compromisso as Dados,
} from "./semana";
import { hojeISO, type Projeto } from "./etapas";

const NOVO = "novo";

function Voltar({ semana }: { semana?: string }) {
  return (
    <p>
      <Link to={semana ? `/agenda?semana=${semana}` : "/agenda"}>Agenda</Link>
    </p>
  );
}

export default function Compromisso() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navegar = useNavigate();
  const criando = id === NOVO;
  const diaPedido = params.get("dia");

  const [carregando, setCarregando] = useState(!criando);
  const [naoEncontrado, setNaoEncontrado] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [projetos, setProjetos] = useState<Projeto[]>([]);
  const [titulo, setTitulo] = useState("");
  const [tipo, setTipo] = useState("REUNIAO");
  const [dia, setDia] = useState(dataValida(diaPedido) ? diaPedido : hojeISO());
  const [inicio, setInicio] = useState("09:00");
  const [fim, setFim] = useState("10:00");
  const [projetoId, setProjetoId] = useState("");
  const [campos, setCampos] = useState<Record<string, string>>({});
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      const [p, c] = await Promise.all([
        chamar("/api/projetos"),
        criando
          ? null
          : chamar(`/api/compromissos/${encodeURIComponent(id ?? "")}`),
      ]);
      if (!ativo) return;
      if (p.status === 200) setProjetos(p.corpo);
      if (c) {
        if (c.status === 200) {
          const d: Dados = c.corpo;
          setTitulo(d.titulo);
          setTipo(d.tipo);
          setDia(d.dia);
          setInicio(d.inicio);
          setFim(d.fim);
          setProjetoId(d.projeto?.id ?? "");
        } else if (c.status === 404) setNaoEncontrado(true);
        else setFalhou(true);
      }
      setCarregando(false);
    }
    carregar();
    return () => {
      ativo = false;
    };
  }, [id, criando]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setCampos({});
    setErro("");
    const corpo = {
      titulo,
      tipo,
      dia: dia || null,
      inicio: inicio || null,
      fim: fim || null,
      projetoId: projetoId || null,
    };
    setEnviando(true);
    const r = criando
      ? await chamar("/api/compromissos", "POST", corpo)
      : await chamar(
          `/api/compromissos/${encodeURIComponent(id ?? "")}`,
          "PUT",
          corpo,
        );
    setEnviando(false);
    if (r.status === 200 || r.status === 201)
      navegar(`/agenda?semana=${segundaDe(r.corpo.dia)}`);
    else if (r.status === 400) setCampos(errosDeCampo(r));
    else if (r.status === 404) setNaoEncontrado(true);
    else setErro(MSG_ERRO_GERAL);
  }

  async function excluir() {
    setErro("");
    setEnviando(true);
    const r = await chamar(
      `/api/compromissos/${encodeURIComponent(id ?? "")}`,
      "DELETE",
    );
    setEnviando(false);
    if (r.status === 204) navegar(`/agenda?semana=${segundaDe(dia)}`);
    else if (r.status === 404) setNaoEncontrado(true);
    else setErro(MSG_ERRO_GERAL);
  }

  if (carregando) return <p role="status">Carregando...</p>;
  if (naoEncontrado)
    return (
      <>
        <h1>Compromisso não encontrado</h1>
        <Voltar />
      </>
    );
  if (falhou) return <p role="alert">{MSG_ERRO_GERAL}</p>;

  return (
    <>
      <Voltar semana={dataValida(dia) ? segundaDe(dia) : undefined} />
      <h1>{criando ? "Novo compromisso" : "Compromisso"}</h1>
      <section className="bloco" aria-label="Dados do compromisso">
        <form onSubmit={enviar} noValidate>
          <Campo
            rotulo="Título"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            erro={campos.titulo}
          />
          <div className="campo">
            <label htmlFor="comp-tipo">Tipo</label>
            <select
              id="comp-tipo"
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              aria-invalid={campos.tipo ? true : undefined}
            >
              {TIPOS.map((t) => (
                <option key={t} value={t}>
                  {ROTULO_TIPO[t]}
                </option>
              ))}
            </select>
            {campos.tipo && <p className="erro-campo">{campos.tipo}</p>}
          </div>
          <Campo
            rotulo="Dia"
            type="date"
            value={dia}
            onChange={(e) => setDia(e.target.value)}
            erro={campos.dia}
          />
          <div className="linha-campos">
            <Campo
              rotulo="Início"
              type="time"
              value={inicio}
              onChange={(e) => setInicio(e.target.value)}
              erro={campos.inicio}
            />
            <Campo
              rotulo="Fim"
              type="time"
              value={fim}
              onChange={(e) => setFim(e.target.value)}
              erro={campos.fim}
            />
          </div>
          <div className="campo">
            <label htmlFor="comp-projeto">Projeto (opcional)</label>
            <select
              id="comp-projeto"
              value={projetoId}
              onChange={(e) => setProjetoId(e.target.value)}
              aria-invalid={campos.projeto ? true : undefined}
            >
              <option value="">Sem projeto</option>
              {projetos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
            {campos.projeto && <p className="erro-campo">{campos.projeto}</p>}
          </div>
          {erro && (
            <p role="alert" className="erro-form">
              {erro}
            </p>
          )}
          <div className="acoes">
            <button type="submit" className="botao" disabled={enviando}>
              Salvar
            </button>
            <Link
              to={
                dataValida(dia) ? `/agenda?semana=${segundaDe(dia)}` : "/agenda"
              }
              className="botao-claro botao-link"
            >
              Cancelar
            </Link>
          </div>
        </form>
      </section>

      {!criando && (
        <section className="bloco" aria-label="Excluir compromisso">
          {!confirmando ? (
            <button
              type="button"
              className="botao-claro"
              onClick={() => setConfirmando(true)}
            >
              Excluir
            </button>
          ) : (
            <>
              <p>Excluir este compromisso?</p>
              <div className="acoes">
                <button
                  type="button"
                  className="botao"
                  onClick={excluir}
                  disabled={enviando}
                >
                  Confirmar exclusão
                </button>
                <button
                  type="button"
                  className="botao-claro"
                  onClick={() => setConfirmando(false)}
                >
                  Manter
                </button>
              </div>
            </>
          )}
        </section>
      )}
    </>
  );
}
