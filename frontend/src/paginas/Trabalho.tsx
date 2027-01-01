import { lazy, Suspense, useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { chamar, MSG_ERRO_GERAL } from '../api'
import { useSessao } from '../sessao'
import { agente, MSG_EXCLUIDO, MSG_MUDOU, useEstudio, type Achado, type Decisao, type Proposta, type Resultado, type TrabalhoCompleto } from './dadosEstudio'
import Cena from './Cena'
import Janela from './Janela'
import ParaEExcluir from './ParaEExcluir'
import { dizer } from './Recado'

// Leitor de PDF e 3D só são baixados quando o trabalho tem prancha ou volume
const Prancha = lazy(() => import('./Prancha'))
const Volumes = lazy(() => import('./Volumes'))

const espera = <p role="status">Carregando...</p>

/** O trabalho do Instagram é conferido na tela Instagram, só pela titular: aqui não há conteúdo. */
function AvisoDoInstagram({ t, voltar }: { t: TrabalhoCompleto; voltar: ReactNode }) {
  const { estado } = useSessao()
  const titular = estado.fase === 'logado' && estado.usuario.papel === 'TITULAR'
  return (
    <div className="estudio">
      <header>
        {voltar}
        <h1 className="trabalho-h1">Sugestão de roteiros para o Instagram</h1>
        <p className="secundario">{subtitulo(t)}</p>
      </header>
      <p className="quadro estudio-aviso" role="note">
        {titular ? (
          <>
            Este trabalho é conferido na tela <Link to="/instagram">Instagram</Link>.
          </>
        ) : (
          'Este trabalho é conferido pela titular, na tela Instagram.'
        )}
      </p>
    </div>
  )
}

function subtitulo(t: TrabalhoCompleto): string {
  const nome = agente(t.agente)?.trabalho.replace('Agente', 'agente') ?? 'agente'
  if (t.estado === 'APROVADO') return t.agente === 'revisao-de-executivos' ? 'Revisão concluída' : 'Aprovado por você.'
  if (t.estado === 'PRONTO') return `Rascunho do ${nome}, esperando sua conferência.`
  if (t.estado === 'DEVOLVIDO') return 'O agente está refazendo.'
  if (t.estado === 'PARADO') return 'Você parou este trabalho.'
  return t.estado === 'FALHOU' ? 'O agente não conseguiu terminar.' : 'O agente está trabalhando.'
}

/** Mostra em negrito o que o agente escreve entre dois asteriscos. */
function rico(texto: string) {
  return texto.split(/\*\*(.+?)\*\*/g).map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : p))
}

function Texto({ texto }: { texto: string }) {
  const blocos = texto.split(/\n+/).filter((l) => l.trim())
  const saida: { lista: boolean; linhas: string[] }[] = []
  for (const l of blocos) {
    const item = /^\s*- /.test(l)
    const ultimo = saida.at(-1)
    if (item && ultimo?.lista) ultimo.linhas.push(l.replace(/^\s*- /, ''))
    else saida.push({ lista: item, linhas: [l.replace(/^\s*- /, '')] })
  }
  return saida.map((b, i) =>
    b.lista ? (
      <ul key={i}>
        {b.linhas.map((l, j) => (
          <li key={j}>{rico(l)}</li>
        ))}
      </ul>
    ) : (
      <p key={i}>{rico(b.linhas[0])}</p>
    ),
  )
}

function Entrega({ r }: { r: Resultado }) {
  return (
    <>
      {(r.secoes ?? []).map((s, i) => (
        <section key={i} className="entrega-secao">
          <h2>{s.titulo}</h2>
          <Texto texto={s.texto} />
        </section>
      ))}
      {(r.tabelas ?? []).map((t, i) => (
        <section key={i} className="entrega-tabela">
          <h2>{t.titulo}</h2>
          <div className="rolagem" tabIndex={0} role="region" aria-label={t.titulo}>
            <table>
              <thead>
                <tr>
                  {t.colunas.map((c, j) => (
                    <th key={j} scope="col">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.linhas.map((l, j) => (
                  <tr key={j}>
                    {l.map((c, k) => (k === 0 ? <th key={k} scope="row">{rico(c)}</th> : <td key={k}>{rico(c)}</td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  )
}

function Observacoes({ r }: { r: Resultado }) {
  return (
    <>
      {r.observacao && (
        <p className="entrega-observacao">
          <strong>Observação do agente:</strong> {rico(r.observacao)}
        </p>
      )}
      {r.perguntas && r.perguntas.length > 0 && (
        <div className="entrega-observacao">
          <strong>O agente precisa saber:</strong>
          <ul>
            {r.perguntas.map((p, i) => (
              <li key={i}>{rico(p)}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

const ROTULO_FASE = { atual: 'Ambiente atual', propostas: 'Duas propostas' }

function Propostas({
  propostas,
  escolha,
  aberto,
  aoEscolher,
}: {
  propostas: Proposta[]
  escolha: string | null
  aberto: boolean
  aoEscolher: (id: string) => void
}) {
  return (
    <fieldset className="propostas" disabled={!aberto}>
      <legend>Propostas</legend>
      <div className="propostas-cartoes">
        {propostas.map((p) => (
          <div key={p.id} className={escolha === p.id ? 'proposta proposta-escolhida' : 'proposta'}>
            <h3>{p.nome}</h3>
            <p>{rico(p.ideia)}</p>
            <dl>
              <dt>Por que</dt>
              <dd>{rico(p.porque)}</dd>
              <dt>O que ganha</dt>
              <dd>{rico(p.ganha)}</dd>
              <dt>O que perde</dt>
              <dd>{rico(p.perde)}</dd>
            </dl>
            <label className="proposta-escolher">
              <input type="radio" name="proposta" checked={escolha === p.id} onChange={() => aoEscolher(p.id)} />
              <span>Escolher esta proposta</span>
            </label>
          </div>
        ))}
      </div>
    </fieldset>
  )
}

function Caderno({ id, caderno }: { id: string; caderno: NonNullable<Resultado['caderno']> }) {
  const [pagina, setPagina] = useState(1)
  const url = `/api/estudio/trabalhos/${id}/caderno`
  const atual = caderno.pranchas[pagina - 1]
  return (
    <section className="quadro caderno" aria-labelledby="t-caderno">
      <h2 id="t-caderno">Caderno</h2>
      <p className="secundario">
        {caderno.paginas === 1 ? '1 prancha' : `${caderno.paginas} pranchas`}, em A3 deitado.
      </p>
      <div className="caderno-corpo">
        <div className="caderno-leitor">
          <Suspense fallback={<p role="status">Carregando o caderno...</p>}>
            <Prancha
              url={url}
              pagina={pagina}
              legenda={`Prancha ${pagina} de ${caderno.paginas}${atual ? ': ' + atual.titulo : ''}`}
              textoFalha="Não consegui abrir o caderno. Tente baixar."
            />
          </Suspense>
        </div>
        <div className="caderno-lado">
          <ol aria-label="Pranchas do caderno">
            {caderno.pranchas.map((p, i) => (
              <li key={i}>
                <button type="button" aria-current={pagina === i + 1} onClick={() => setPagina(i + 1)}>
                  {i + 1}. {p.titulo}
                </button>
              </li>
            ))}
          </ol>
          {caderno.total && (
            <p className="caderno-total">
              <strong>Total das compras:</strong> {caderno.total}
            </p>
          )}
          <a className="botao" href={`${url}?baixar=1`} download>
            Baixar o caderno (PDF)
          </a>
        </div>
      </div>
    </section>
  )
}

const enderecoDoSvg = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

function Devolver({ aoFechar, aoDevolver }: { aoFechar: () => void; aoDevolver: (comentario: string) => Promise<void> }) {
  const [comentario, setComentario] = useState('')
  const [enviando, setEnviando] = useState(false)
  return (
    <Janela titulo="Devolver ao agente" aoFechar={aoFechar}>
      <form
        className="janela-form"
        onSubmit={async (e: FormEvent) => {
          e.preventDefault()
          if (!comentario.trim()) return
          setEnviando(true)
          await aoDevolver(comentario)
          setEnviando(false)
        }}
      >
        <label>
          O que ele deve refazer
          <textarea
            rows={3}
            required
            maxLength={4000}
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
            placeholder="Ex.: confira também os níveis e a prancha de cobertura"
          />
        </label>
        <div className="acoes">
          <button type="submit" className="botao" disabled={enviando}>
            Devolver
          </button>
          <button type="button" className="botao-claro" onClick={aoFechar}>
            Cancelar
          </button>
        </div>
      </form>
    </Janela>
  )
}

function Revisao({
  t,
  achados,
  aoDecidir,
  aoConcluir,
  aoDevolver,
}: {
  t: TrabalhoCompleto
  achados: Achado[]
  aoDecidir: (n: number, d: Decisao | null) => void
  aoConcluir: () => void
  aoDevolver: () => void
}) {
  const [foco, setFoco] = useState(achados[0].n)
  const aberto = t.estado === 'PRONTO'
  const faltam = achados.filter((a) => !t.decisoes[a.n]).length
  const correcoes = achados.filter((a) => t.decisoes[a.n] === 'CORRIGIR').length
  const nota = !aberto
    ? 'Concluída'
    : faltam > 0
      ? `Faltam ${faltam}`
      : correcoes === 0
        ? 'Nenhuma correção marcada'
        : correcoes === 1
          ? 'A correção vira tarefa'
          : `As ${correcoes} correções viram tarefas`
  return (
    <div className="revisao">
      <div className="quadro revisao-prancha">
        <Suspense fallback={espera}>
          <Prancha trabalhoId={t.id} achados={achados} foco={achados.find((a) => a.n === foco) ?? achados[0]} decisoes={t.decisoes} aoFocar={setFoco} />
        </Suspense>
      </div>
      <section className="quadro revisao-lista" aria-labelledby="t-achados">
        <h2 id="t-achados">Apontamentos</h2>
        <ol>
          {achados.map((a) => {
            const d = t.decisoes[a.n]
            return (
              <li key={a.n} className={a.n === foco ? 'achado achado-foco' : 'achado'}>
                <button type="button" className="achado-abrir" aria-current={a.n === foco} onClick={() => setFoco(a.n)}>
                  <span className={d ? 'achado-numero achado-decidido' : 'achado-numero'} aria-hidden="true">
                    {a.n}
                  </span>
                  <span>
                    <strong>{a.titulo}</strong>
                    <span className="secundario">{rico(a.texto)}</span>
                  </span>
                </button>
                <div className="achado-acoes">
                  {!d && aberto && (
                    <>
                      <button type="button" className="botao-claro" aria-label={`Corrigir: ${a.titulo}`} onClick={() => aoDecidir(a.n, 'CORRIGIR')}>
                        Corrigir
                      </button>
                      <button type="button" className="botao-claro" aria-label={`Não procede: ${a.titulo}`} onClick={() => aoDecidir(a.n, 'NAO_PROCEDE')}>
                        Não procede
                      </button>
                    </>
                  )}
                  {d && (
                    <span className="achado-decisao">
                      {d === 'CORRIGIR' ? 'Vai para correção' : 'Não procede'}
                      {aberto && (
                        <button type="button" className="botao-texto" aria-label={`Desfazer: ${a.titulo}`} onClick={() => aoDecidir(a.n, null)}>
                          Desfazer
                        </button>
                      )}
                    </span>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
        <div className="revisao-fim">
          <button type="button" className="botao" disabled={!aberto || faltam > 0} onClick={aoConcluir}>
            Concluir revisão
          </button>
          {aberto && (
            <button type="button" className="botao-claro" onClick={aoDevolver}>
              Devolver
            </button>
          )}
          <span className="secundario">{nota}</span>
        </div>
      </section>
    </div>
  )
}

export default function Trabalho() {
  const { id } = useParams()
  const navegar = useNavigate()
  const { atualizar } = useEstudio()
  const [t, setT] = useState<TrabalhoCompleto | null>(null)
  const [falha, setFalha] = useState<'' | 'nao-achou' | 'erro'>('')
  const [devolvendo, setDevolvendo] = useState(false)
  const [ampliado, setAmpliado] = useState(false)
  const [comentario, setComentario] = useState('')
  const [ocupado, setOcupado] = useState(false)
  // Sem escolha dela, o próximo agente começa, a não ser que já tenha sido chamado
  const [escolha, setEscolha] = useState<boolean | null>(null)
  const [proposta, setProposta] = useState<string | null>(null)
  const jaCarregou = useRef(false)

  const carregar = useCallback(async () => {
    const r = await chamar(`/api/estudio/trabalhos/${encodeURIComponent(id ?? '')}`)
    if (r.status === 200) {
      jaCarregou.current = true
      setT(r.corpo)
      setFalha('')
    } else if (r.status === 404 && jaCarregou.current) {
      // Excluído em outra janela enquanto este estava aberto
      dizer(MSG_EXCLUIDO)
      navegar('/estudio')
    } else setFalha(r.status === 404 ? 'nao-achou' : 'erro')
  }, [id, navegar])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void carregar()
  }, [carregar])

  async function agir(acao: string, corpo?: unknown): Promise<(TrabalhoCompleto & { comecou?: string | null }) | null> {
    setOcupado(true)
    const r = await chamar(`/api/estudio/trabalhos/${id}/${acao}`, 'POST', corpo)
    setOcupado(false)
    if (r.status === 200) {
      setT(r.corpo)
      void atualizar()
      return r.corpo
    }
    dizer(r.status === 409 ? 'Este trabalho mudou. Confira de novo' : MSG_ERRO_GERAL)
    if (r.status === 409) await carregar()
    return null
  }

  async function tentarDeNovo() {
    setOcupado(true)
    const r = await chamar(`/api/estudio/trabalhos/${id}/tentar`, 'POST')
    setOcupado(false)
    dizer(r.status === 200 ? 'Pedido enviado ao agente' : r.status === 409 ? MSG_MUDOU : MSG_ERRO_GERAL)
    if (r.status === 200) setT(r.corpo)
    else if (r.status === 409) await carregar()
    void atualizar()
  }

  async function depoisDeParar() {
    await carregar()
    await atualizar()
  }

  async function devolver(texto: string) {
    if (!texto.trim()) return dizer('Escreva o que o agente deve mudar')
    if (await agir('devolver', { comentario: texto })) {
      dizer('Devolvido ao agente')
      navegar('/estudio')
    }
  }

  async function aprovar(seguir: boolean) {
    const nomeEscolhido = t?.resultado?.propostas?.find((p) => p.id === proposta)?.nome
    const feito = await agir('aprovar', { seguir, comentario, ...(proposta ? { escolha: proposta } : {}) })
    if (!feito) return
    const seguinte = feito.comecou && agente(feito.comecou)
    const base = nomeEscolhido ? `Trabalho aprovado, proposta escolhida: ${nomeEscolhido}` : 'Trabalho aprovado'
    dizer(seguinte ? `${base}. ${seguinte.nome} é o próximo e já recebeu o pedido` : base)
  }

  async function fazerPropostas() {
    if (await agir('devolver', { propostas: true, ...(comentario.trim() ? { comentario } : {}) })) {
      dizer('Propostas pedidas ao agente')
      navegar('/estudio')
    }
  }

  async function concluirRevisao() {
    const feito = await agir('aprovar')
    if (!feito) return
    const n = Object.values(feito.decisoes).filter((d) => d === 'CORRIGIR').length
    dizer(`Revisão concluída. ${n === 0 ? 'Nenhuma correção' : n === 1 ? '1 correção foi para as tarefas' : `${n} correções foram para as tarefas`}`)
  }

  const voltar = (
    <Link to="/estudio" className="voltar">
      Voltar ao estúdio
    </Link>
  )
  if (falha)
    return (
      <div className="estudio">
        {voltar}
        <p role="alert">{falha === 'nao-achou' ? 'Trabalho não encontrado' : MSG_ERRO_GERAL}</p>
      </div>
    )
  if (!t) return espera
  if (t.agente === 'instagram') return <AvisoDoInstagram t={t} voltar={voltar} />

  const r = t.estado === 'PRONTO' || t.estado === 'APROVADO' ? t.resultado : null
  const achados = r?.achados ?? []
  const seguinte = t.proximo && agente(t.proximo.agente)
  const seguir = !!t.proximo && (escolha ?? !t.proximo.jaPedido)
  const visual = r?.desenho || r?.volumes?.length
  const fase = r?.fase
  const propostas = fase === 'propostas' ? (r?.propostas ?? []) : []
  const escolhida = t.estado === 'APROVADO' ? (t.escolha ?? null) : proposta
  return (
    <div className="estudio">
      <header>
        {voltar}
        <h1 className="trabalho-h1">
          {t.titulo.replace(/[\s.,;:]+$/, '')}, {t.projeto?.nome}
        </h1>
        {r?.fase && <p className="etiqueta etiqueta-fase">{ROTULO_FASE[r.fase]}</p>}
        <p className="secundario">{subtitulo(t)}</p>
        {r && <p className="entrega-resumo">{rico(r.resumo)}</p>}
        <div className="acoes trabalho-gestao">
          {(t.estado === 'PARADO' || t.estado === 'FALHOU') && (
            <button type="button" className="botao-claro" disabled={ocupado} onClick={() => void tentarDeNovo()}>
              Tentar de novo
            </button>
          )}
          <ParaEExcluir t={t} aoMudar={depoisDeParar} aoExcluir={() => {
              void atualizar()
              navegar('/estudio')
            }} />
        </div>
      </header>

      {r && achados.length > 0 && (
        <>
          <Observacoes r={r} />
          <Revisao
            key={t.rodada}
            t={t}
            achados={achados}
            aoDecidir={(n, d) => void agir('decisao', { achado: n, decisao: d })}
            aoConcluir={() => void concluirRevisao()}
            aoDevolver={() => setDevolvendo(true)}
          />
          {(r.secoes?.length || r.tabelas?.length) && (
            <div className="quadro entrega">
              <Entrega r={r} />
            </div>
          )}
        </>
      )}

      {r?.caderno && <Caderno id={t.id} caderno={r.caderno} />}

      {r?.cena && <Cena key={t.rodada} codigo={r.cena.codigo} />}

      {r && achados.length === 0 && (
        <div className={visual ? 'conferencia' : undefined}>
          {visual && (
            <div className="quadro conferencia-visual">
              {r.desenho && (
                <figure>
                  {/* Como imagem, o navegador não executa nada que venha dentro do SVG */}
                  <button type="button" className="desenho-abrir" aria-label="Ampliar o desenho" onClick={() => setAmpliado(true)}>
                    <img src={enderecoDoSvg(r.desenho.svg)} alt={r.desenho.legenda} />
                  </button>
                  <figcaption className="secundario">{r.desenho.legenda.replace(/\.$/, '')}. Clique para ampliar.</figcaption>
                </figure>
              )}
              {r.volumes && r.volumes.length > 0 && (
                <Suspense fallback={espera}>
                  <Volumes volumes={r.volumes} />
                </Suspense>
              )}
            </div>
          )}
          <div className="quadro entrega">
            {propostas.length > 0 && <Propostas propostas={propostas} escolha={escolhida} aberto={t.estado === 'PRONTO'} aoEscolher={setProposta} />}
            <Entrega r={r} />
            <Observacoes r={r} />
            {t.estado === 'PRONTO' && (
              <div className="conferencia-fim">
                <label>
                  Comentário para o agente
                  <textarea
                    rows={2}
                    maxLength={4000}
                    value={comentario}
                    onChange={(e) => setComentario(e.target.value)}
                    placeholder="Ex.: deixe o vão do meio mais alto para a TV"
                  />
                </label>
                {seguinte && fase !== 'atual' && (
                  <label className="aprovar-seguir">
                    <input type="checkbox" checked={seguir} onChange={(e) => setEscolha(e.target.checked)} />
                    <span>
                      Ao aprovar, começar {seguinte.nome} com esta entrega
                      <span className="secundario">
                        {t.proximo?.jaPedido
                          ? 'Você já chamou este agente depois deste trabalho. Marque para ele fazer outro.'
                          : 'O comentário acima, se houver, vai junto.'}
                      </span>
                    </span>
                  </label>
                )}
                <div className="acoes">
                  {fase === 'atual' ? (
                    <button type="button" className="botao" disabled={ocupado} onClick={() => void fazerPropostas()}>
                      Está certo, fazer as propostas
                    </button>
                  ) : (
                    <button type="button" className="botao" disabled={ocupado || (fase === 'propostas' && !proposta)} onClick={() => void aprovar(seguir)}>
                      Aprovar
                    </button>
                  )}
                  <button type="button" className="botao-claro" disabled={ocupado} onClick={() => void devolver(comentario)}>
                    Devolver com comentário
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {ampliado && r?.desenho && (
        <Janela titulo="Desenho" apoio={r.desenho.legenda} aoFechar={() => setAmpliado(false)}>
          <div className="desenho-ampliado" tabIndex={0} role="region" aria-label="Desenho ampliado">
            <img src={enderecoDoSvg(r.desenho.svg)} alt={r.desenho.legenda} />
          </div>
        </Janela>
      )}
      {devolvendo && <Devolver aoFechar={() => setDevolvendo(false)} aoDevolver={devolver} />}
    </div>
  )
}
