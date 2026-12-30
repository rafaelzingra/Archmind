import { useCallback, useEffect, useRef, useState } from "react";
import { chamar, MSG_ERRO_GERAL } from "../api";
import JanelaConexao, { type ModoConexao } from "./JanelaConexao";
import JanelaInstagram, { type Pedido } from "./JanelaInstagram";
import PainelSugestoes from "./PainelSugestoes";
import { dizer } from "./Recado";
import Salvo from "./Salvo";
import {
  alturaBarra,
  linhaPublicacao,
  maiorValor,
  numeroBR,
  rotuloSemana,
  textoAtualizado,
  textoDiferenca,
  textoDoMotivo,
  textoErroDeAtualizacao,
  type DadosInstagram,
  type RoteiroIg,
} from "./dadosInstagram";

const MSG_NAO_ENCONTRADO = "Item não encontrado";

function Roteiro({
  r,
  aberto,
  aoAlternar,
  aoCriarTarefa,
  aoApagar,
}: {
  r: RoteiroIg;
  aberto: boolean;
  aoAlternar: () => void;
  aoCriarTarefa: () => void;
  aoApagar: () => void;
}) {
  return (
    <li className="ig-roteiro">
      <button
        type="button"
        className="ig-abrir"
        aria-expanded={aberto}
        aria-label={`${aberto ? "Fechar" : "Ver"} ${r.titulo}`}
        onClick={aoAlternar}
      >
        <span className="ig-texto">
          <strong>{r.titulo}</strong>
          <span className="secundario">{r.formato}</span>
          {r.fonte === "AGENTE" && (
            <span className="etiqueta ig-origem">Sugestão do agente</span>
          )}
        </span>
        <span className="ig-ver">{aberto ? "Fechar" : "Ver"}</span>
      </button>
      {aberto && (
        <div className="ig-aberto">
          <ol className="ig-cenas-lista">
            {r.cenas.map((c, i) => (
              <li key={i}>
                <span className="ig-quando">{c.quando}</span>
                <span>{c.texto}</span>
              </li>
            ))}
          </ol>
          <div className="acoes">
            {r.tarefaId === null ? (
              <button type="button" className="botao" onClick={aoCriarTarefa}>
                Criar tarefa de gravação
              </button>
            ) : (
              <strong className="ig-tarefa-ok">Está nas suas tarefas</strong>
            )}
            <button
              type="button"
              className="botao-discreto"
              onClick={aoApagar}
            >
              Apagar roteiro
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

export default function Instagram() {
  const [dados, setDados] = useState<DadosInstagram | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [falhou, setFalhou] = useState(false);
  const [aviso, setAviso] = useState("");
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [salvo, setSalvo] = useState(0);
  const [aberto, setAberto] = useState<string | null>(null);
  const [conectando, setConectando] = useState<ModoConexao | null>(null);
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async () => {
    const r = await chamar("/api/instagram");
    if (r.status === 200) {
      setDados(r.corpo);
      setFalhou(false);
    } else setFalhou(true);
    setCarregando(false);
    return r.status === 200 ? (r.corpo as DadosInstagram) : null;
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, [carregar]);

  // Volta do login da Meta: ?conexao=ok, escolher ou erro (com o motivo)
  const volta = useRef(new URLSearchParams(window.location.search));
  useEffect(() => {
    const resultado = volta.current.get("conexao");
    if (!resultado) return;
    window.history.replaceState(null, "", window.location.pathname);
    // O recado só aparece depois da primeira carga, quando a tela já está montada
    if (resultado === "ok") void carregar().then(() => dizer("Instagram conectado"));
    else if (resultado === "escolher") setConectando("conectar");
    else setAviso(textoDoMotivo(volta.current.get("motivo")));
  }, [carregar]);

  // Com o agente trabalhando, o resultado aparece sozinho
  const trabalhando =
    dados?.sugestao?.estado === "ANDANDO" || dados?.sugestao?.estado === "DEVOLVIDO";
  useEffect(() => {
    if (!trabalhando) return;
    const consultar = () => {
      if (!document.hidden) void carregar();
    };
    const timer = window.setInterval(consultar, 5000);
    return () => window.clearInterval(timer);
  }, [trabalhando, carregar]);

  async function aposSugestao(aviso?: string) {
    setPedido(null);
    setAviso(aviso ?? "");
    await carregar();
  }

  async function aposSalvar() {
    setPedido(null);
    setAviso("");
    await carregar();
    setSalvo((n) => n + 1);
  }

  async function aposConexao(recado: string) {
    setAviso("");
    const novos = await carregar();
    // Token colado com várias contas: a janela segue aberta, agora para escolher
    setConectando(novos?.conexao?.situacao === "ESCOLHER" ? "conectar" : null);
    if (recado) dizer(recado);
  }

  async function atualizarAgora() {
    setAviso("");
    setAtualizando(true);
    const r = await chamar("/api/instagram/conexao/atualizar", "POST");
    setAtualizando(false);
    if (r.status === 200) {
      await carregar();
      dizer("Atualizado");
    } else if (r.status === 429) setAviso("Aguarde um minuto para atualizar de novo");
    else if (r.status === 409 && r.corpo?.erro === "atualizando")
      setAviso("Já está atualizando. Espere um instante");
    else if (r.status === 409) await carregar();
    else if (r.status === 502) {
      await carregar();
      setAviso("Não foi possível atualizar agora");
    } else setAviso(MSG_ERRO_GERAL);
  }

  async function naoEncontrado() {
    setPedido(null);
    await carregar();
    setAviso(MSG_NAO_ENCONTRADO);
  }

  async function criarTarefa(r: RoteiroIg) {
    setAviso("");
    const resp = await chamar(`/api/instagram/roteiros/${r.id}/tarefa`, "POST");
    if (resp.status === 200 || resp.status === 201) {
      await carregar();
      dizer("Tarefa criada para sexta");
    } else if (resp.status === 404) await naoEncontrado();
    else setAviso(MSG_ERRO_GERAL);
  }

  const maior = dados ? maiorValor(dados.semanas) : 0;

  const sugestao = dados?.sugestao ?? null;
  const painel = (
    <PainelSugestoes
      sugestao={sugestao}
      aoPedir={() => setPedido({ tipo: "sugerir", assunto: sugestao?.assunto ?? "" })}
      aoDevolver={() => sugestao && setPedido({ tipo: "devolver-sugestao", id: sugestao.id })}
      aoMudar={aposSugestao}
    />
  );

  const botoes = (
    <div className="ig-botoes">
      <button
        type="button"
        className="botao"
        onClick={() => setPedido({ tipo: "semana" })}
      >
        Informar números da semana
      </button>
      <button
        type="button"
        className="botao-claro"
        onClick={() => setPedido({ tipo: "publicacao" })}
      >
        Informar publicação
      </button>
      <button
        type="button"
        className="botao-claro"
        onClick={() => setPedido({ tipo: "roteiro" })}
      >
        Novo roteiro
      </button>
    </div>
  );

  const conexao = dados?.conexao;
  const ligada = conexao?.situacao === "CONECTADA";
  const erroDeBusca = conexao ? textoErroDeAtualizacao(conexao) : null;

  return (
    <>
      <div className="titulo-linha">
        <div>
          <h1>Instagram</h1>
          <p className="secundario ig-sub">
            {ligada
              ? "Últimas quatro semanas da conta conectada"
              : "Últimas quatro semanas, com os números que você informa"}
          </p>
        </div>
        {conexao && !falhou && (
          <div className="ig-conexao">
            {(ligada || conexao.situacao === "VENCIDA") && (
              <div className="ig-situacao">
                {conexao.conta && <strong>{conexao.conta}</strong>}
                <span
                  className={
                    conexao.situacao === "VENCIDA"
                      ? "ig-estado ig-vencida"
                      : "secundario ig-estado"
                  }
                >
                  {textoAtualizado(conexao)}
                </span>
                {erroDeBusca && (
                  <span className="ig-estado ig-vencida">{erroDeBusca}</span>
                )}
              </div>
            )}
            <div className="ig-conexao-botoes">
              {ligada ? (
                <>
                  <button
                    type="button"
                    className="botao-claro"
                    disabled={atualizando}
                    onClick={atualizarAgora}
                  >
                    Atualizar agora
                  </button>
                  <button
                    type="button"
                    className="botao-claro"
                    onClick={() => setConectando("desconectar")}
                  >
                    Desconectar
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="botao"
                  onClick={() => setConectando("conectar")}
                >
                  Conectar Instagram
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {carregando && <p role="status">Carregando...</p>}
      {falhou && <p role="alert">{MSG_ERRO_GERAL}</p>}
      {aviso && (
        <p role="alert" className="erro-form">
          {aviso}
        </p>
      )}

      {dados && !falhou && (
        <>
          {!dados.vazio && botoes}

          {dados.vazio ? (
            <>
              <section className="bloco ig-comecar" aria-label="Como começar">
                <h2>Como começar</h2>
                <p>
                  Informe os números da semana, as publicações e os roteiros nos
                  botões abaixo.
                </p>
                <p className="secundario">
                  Enquanto nada for informado, esta área não mostra números.
                </p>
                {conexao && !ligada && (
                  <p className="secundario">
                    Ou conecte sua conta do Instagram, no botão do alto da tela.
                  </p>
                )}
              </section>
              {botoes}
              {painel}
            </>
          ) : (
            <>
              <div className="ig-par">
                <section
                  className="bloco ig-barras-painel"
                  aria-label="Visualizações por semana"
                >
                  <h2>Visualizações por semana</h2>
                  <ul className="ig-barras">
                    {dados.semanas.map((s) => (
                      <li key={s.inicio} className="ig-barra-item">
                        <span className="ig-barra-area">
                          <span className="ig-barra-valor">
                            {numeroBR(s.visualizacoes)}
                          </span>
                          <span
                            className="ig-barra"
                            aria-hidden="true"
                            style={{
                              height: `${alturaBarra(s.visualizacoes, maior)}%`,
                            }}
                          />
                        </span>
                        <span className="ig-barra-rotulo secundario">
                          {rotuloSemana(s.inicio, s.fim)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="bloco ig-conta" aria-label="Conta">
                  <h2>Conta</h2>
                  <dl>
                    <div>
                      <dt>Seguidores</dt>
                      <dd>
                        <strong>{numeroBR(dados.conta.seguidores)}</strong>
                        {dados.conta.seguidoresDiferenca !== null && (
                          <span className="secundario">
                            {textoDiferenca(dados.conta.seguidoresDiferenca)}
                          </span>
                        )}
                      </dd>
                    </div>
                    {(
                      [
                        ["Visualizações", dados.conta.visualizacoes, "no período"],
                        [
                          "Interações",
                          dados.conta.interacoes,
                          "curtidas, comentários e salvos",
                        ],
                        [
                          "Visitas ao perfil",
                          dados.conta.visitasPerfil,
                          "no período",
                        ],
                      ] as const
                    ).map(([nome, v, nota]) => (
                      <div key={nome}>
                        <dt>{nome}</dt>
                        <dd>
                          <strong>{numeroBR(v)}</strong>
                          {v !== null && (
                            <span className="secundario">{nota}</span>
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </div>

              {painel}

              <div className="ig-par">
                <section className="bloco" aria-label="O que mais funcionou">
                  <h2>O que mais funcionou</h2>
                  {dados.publicacoes.length === 0 ? (
                    <p className="secundario ig-nada">Nenhuma publicação ainda</p>
                  ) : (
                    <ul className="ig-lista">
                      {dados.publicacoes.map((p) => (
                        <li key={p.id} className="ig-linha">
                          <span className="ig-texto">
                            <strong>{p.titulo}</strong>
                            <span className="secundario">
                              {linhaPublicacao(p)}
                            </span>
                          </span>
                          <strong className="ig-num">
                            {numeroBR(p.visualizacoes)}
                          </strong>
                          {p.apagavel !== false && (
                            <button
                              type="button"
                              className="botao-discreto"
                              aria-label={`Apagar ${p.titulo}`}
                              onClick={() =>
                                setPedido({ tipo: "apagar-publicacao", item: p })
                              }
                            >
                              Apagar
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="bloco" aria-label="Roteiros">
                  <h2>Roteiros</h2>
                  {dados.roteiros.length === 0 ? (
                    <p className="secundario ig-nada">Nenhum roteiro ainda</p>
                  ) : (
                    <ul className="ig-lista">
                      {dados.roteiros.map((r) => (
                        <Roteiro
                          key={r.id}
                          r={r}
                          aberto={aberto === r.id}
                          aoAlternar={() =>
                            setAberto(aberto === r.id ? null : r.id)
                          }
                          aoCriarTarefa={() => criarTarefa(r)}
                          aoApagar={() =>
                            setPedido({ tipo: "apagar-roteiro", item: r })
                          }
                        />
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </>
          )}
        </>
      )}

      {pedido && dados && (
        <JanelaInstagram
          pedido={pedido}
          dados={dados}
          aoSalvo={aposSalvar}
          aoFechar={() => setPedido(null)}
          aoNaoEncontrado={naoEncontrado}
        />
      )}
      {conectando && conexao && (
        <JanelaConexao
          modo={conectando}
          conexao={conexao}
          aoFeito={aposConexao}
          aoFechar={() => setConectando(null)}
        />
      )}
      <Salvo chave={salvo} />
    </>
  );
}
