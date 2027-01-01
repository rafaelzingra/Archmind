import { useState } from "react";
import { chamar, MSG_ERRO_GERAL } from "../api";
import {
  botaoDePedir,
  marcadasValidas,
  textoDoPedido,
  type IdeiaIg,
  type SugestaoIg,
} from "./dadosInstagram";
import ParaEExcluir from "./ParaEExcluir";
import { dizer } from "./Recado";

function Ideia({
  i,
  marcada,
  aberta,
  aoMarcar,
  aoAlternar,
}: {
  i: IdeiaIg;
  marcada: boolean;
  aberta: boolean;
  aoMarcar: () => void;
  aoAlternar: () => void;
}) {
  return (
    <li className="ig-roteiro ig-ideia">
      <div className="ig-ideia-topo">
        <input
          type="checkbox"
          className="ig-marca"
          checked={marcada}
          onChange={aoMarcar}
          aria-label={`Escolher ${i.titulo}`}
        />
        <button
          type="button"
          className="ig-abrir"
          aria-expanded={aberta}
          aria-label={`${aberta ? "Fechar" : "Ver"} ${i.titulo}`}
          onClick={aoAlternar}
        >
          <span className="ig-texto">
            <strong>{i.titulo}</strong>
            <span className="secundario">{i.formato}</span>
          </span>
          <span className="ig-ver">{aberta ? "Fechar" : "Ver"}</span>
        </button>
      </div>
      {aberta && (
        <div className="ig-aberto ig-ideia-corpo">
          <div>
            <strong>Por que esta ideia</strong>
            <p className="ig-motivo">{i.motivo}</p>
          </div>
          <ol className="ig-cenas-lista">
            {i.cenas.map((c, k) => (
              <li key={k}>
                <span className="ig-quando">{c.quando}</span>
                <span>{c.texto}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </li>
  );
}

const alvo = (s: SugestaoIg) => ({
  id: s.id,
  titulo: "Sugestão de roteiros para o Instagram",
  estado: s.estado,
  agente: "instagram",
  projeto: null,
});

type Props = {
  sugestao: SugestaoIg | null;
  aoPedir: () => void;
  aoDevolver: () => void;
  /** Recarrega a tela; recebe um aviso opcional para mostrar */
  aoMudar: (aviso?: string) => Promise<void>;
};

// Painel "Roteiros sugeridos" (019): pedir ao agente, ler as três ideias e decidir.
export default function PainelSugestoes({ sugestao, aoPedir, aoDevolver, aoMudar }: Props) {
  const [marcadas, setMarcadas] = useState<number[]>([]);
  const [aberta, setAberta] = useState<number | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const botao = botaoDePedir(sugestao);
  const ideias = sugestao?.ideias ?? [];
  const escolhidas = marcadasValidas(marcadas, ideias);

  function marcar(n: number) {
    setMarcadas(marcadas.includes(n) ? marcadas.filter((x) => x !== n) : [...marcadas, n]);
  }

  async function aprovar() {
    if (!sugestao || escolhidas.length === 0) return;
    setErro("");
    setEnviando(true);
    const r = await chamar(`/api/instagram/sugestoes/${sugestao.id}/aprovar`, "POST", { ideias: escolhidas });
    setEnviando(false);
    if (r.status === 200) {
      setMarcadas([]);
      setAberta(null);
      await aoMudar();
      dizer(escolhidas.length === 1 ? "Roteiro adicionado" : "Roteiros adicionados");
    } else if (r.status === 409 || r.status === 404) {
      setMarcadas([]);
      await aoMudar("Este pedido mudou. Veja o painel de novo");
    } else setErro(r.corpo?.campos?.ideias ?? MSG_ERRO_GERAL);
  }

  return (
    <section className="bloco ig-sugestao" aria-label="Roteiros sugeridos">
      <div className="ig-sugestao-topo">
        <h2>Roteiros sugeridos</h2>
        <button
          type="button"
          className="botao"
          disabled={botao.motivo !== null}
          aria-describedby={botao.motivo ? "ig-sug-motivo" : undefined}
          onClick={aoPedir}
        >
          {botao.rotulo}
        </button>
      </div>
      {botao.motivo && (
        <p id="ig-sug-motivo" className="secundario ig-sug-nota">
          {botao.motivo}
        </p>
      )}

      {sugestao === null && (
        <div className="ig-sug-corpo">
          <p>
            O agente lê os seus projetos (sem nome de cliente), o assunto que você der e os números que você informou,
            e propõe três ideias com roteiro em cenas.
          </p>
          <p className="secundario">Você escolhe quais viram roteiro. Nada é publicado.</p>
        </div>
      )}

      {sugestao && sugestao.estado !== "PRONTO" && (
        <div className="ig-sug-corpo" role="status">
          <p>
            <strong>{textoDoPedido(sugestao)}</strong>
          </p>
          {sugestao.assunto && <p className="secundario">Assunto: {sugestao.assunto}</p>}
          {(sugestao.estado === "ANDANDO" || sugestao.estado === "DEVOLVIDO") && (
            <>
              {sugestao.passo && <p className="secundario">{sugestao.passo}</p>}
              <p className="secundario">Pode levar alguns minutos. O resultado aparece aqui sozinho.</p>
            </>
          )}
          <div className="acoes ig-sug-acoes">
            <ParaEExcluir t={alvo(sugestao)} aoMudar={() => aoMudar()} simples />
          </div>
          {sugestao.estado === "FALHOU" && sugestao.erro && (
            <p role="alert" className="erro-form">
              {sugestao.erro}
            </p>
          )}
        </div>
      )}

      {sugestao?.estado === "PRONTO" && (
        <div className="ig-sug-corpo">
          <p className="secundario">
            {textoDoPedido(sugestao)}
            {sugestao.assunto ? ` Assunto: ${sugestao.assunto}.` : ""} Marque as que quer em "Roteiros".
          </p>
          <ul className="ig-lista ig-ideias">
            {ideias.map((i) => (
              <Ideia
                key={i.n}
                i={i}
                marcada={escolhidas.includes(i.n)}
                aberta={aberta === i.n}
                aoMarcar={() => marcar(i.n)}
                aoAlternar={() => setAberta(aberta === i.n ? null : i.n)}
              />
            ))}
          </ul>
          {erro && (
            <p role="alert" className="erro-form">
              {erro}
            </p>
          )}
          <div className="acoes ig-sug-acoes">
            <button type="button" className="botao" disabled={escolhidas.length === 0 || enviando} onClick={aprovar}>
              Aprovar escolhidas
            </button>
            <button type="button" className="botao-claro" disabled={enviando} onClick={aoDevolver}>
              Devolver com comentário
            </button>
            <ParaEExcluir t={alvo(sugestao)} aoMudar={() => aoMudar()} simples />
          </div>
        </div>
      )}
    </section>
  );
}
