import { useRef, useState } from 'react'
import { chamar, enviarArquivo, MSG_ERRO_GERAL } from '../api'
import { dataHoraBR, extensaoDe, LIMITE_BYTES, tamanhoBR, useArquivos, type Arquivo, type Versao } from './arquivos'

type ErroEnvio = { nome: string; mensagem: string }
type Visualizacao = { titulo: string; url: string; imagem: boolean }

function mensagemDeEnvio(status: number, erro?: string): string {
  if (status === 413 || erro === 'arquivo_grande') return 'Arquivo maior que 50 MB'
  if (erro === 'arquivo_vazio') return 'Arquivo vazio'
  if (erro === 'nome_invalido') return 'Nome de arquivo inválido (até 200 caracteres, sem barras)'
  return MSG_ERRO_GERAL
}

export default function AbaArquivos({ projetoId }: { projetoId: string }) {
  const { arquivos, falhou, atualizar } = useArquivos(projetoId)
  const [enviando, setEnviando] = useState<string | null>(null)
  const [errosEnvio, setErrosEnvio] = useState<ErroEnvio[]>([])
  const [expandidos, setExpandidos] = useState<Set<string>>(new Set())
  const [visualizacao, setVisualizacao] = useState<Visualizacao | null>(null)
  const [erroLink, setErroLink] = useState('')
  const [arrastando, setArrastando] = useState(false)
  const entrada = useRef<HTMLInputElement>(null)

  async function enviar(lista: File[]) {
    if (lista.length === 0) return
    setErrosEnvio([])
    const erros: ErroEnvio[] = []
    for (const f of lista) {
      if (f.size === 0) {
        erros.push({ nome: f.name, mensagem: 'Arquivo vazio' })
        continue
      }
      if (f.size > LIMITE_BYTES) {
        erros.push({ nome: f.name, mensagem: 'Arquivo maior que 50 MB' })
        continue
      }
      setEnviando(f.name)
      const r = await enviarArquivo(`/api/projetos/${encodeURIComponent(projetoId)}/arquivos`, f)
      if (r.status !== 201) erros.push({ nome: f.name, mensagem: mensagemDeEnvio(r.status, r.corpo?.erro) })
    }
    setEnviando(null)
    setErrosEnvio(erros)
    await atualizar()
  }

  async function pedirLink(arquivo: Arquivo, v: Versao, baixar = false) {
    setErroLink('')
    const r = await chamar(
      `/api/projetos/${encodeURIComponent(projetoId)}/arquivos/${encodeURIComponent(arquivo.id)}/versoes/${v.numero}/link${baixar ? '?baixar=true' : ''}`,
    )
    if (r.status !== 200 || typeof r.corpo?.url !== 'string') {
      setErroLink(MSG_ERRO_GERAL)
      return null
    }
    return r.corpo as { url: string; abreNaTela: boolean }
  }

  async function abrir(arquivo: Arquivo, v: Versao) {
    const link = await pedirLink(arquivo, v)
    if (!link || !link.abreNaTela) return
    const ext = extensaoDe(arquivo.nome)
    setVisualizacao({
      titulo: `${arquivo.nome} · v${v.numero}`,
      url: link.url,
      imagem: ext !== 'pdf',
    })
  }

  async function baixar(arquivo: Arquivo, v: Versao) {
    const link = await pedirLink(arquivo, v, true)
    if (!link) return
    const a = document.createElement('a')
    a.href = link.url
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  function alternar(id: string) {
    setExpandidos((atual) => {
      const novo = new Set(atual)
      if (novo.has(id)) novo.delete(id)
      else novo.add(id)
      return novo
    })
  }

  function acoes(arquivo: Arquivo, v: Versao) {
    return (
      <span className="acoes">
        {v.abreNaTela && (
          <button
            type="button"
            className="botao-claro"
            aria-label={`Abrir ${arquivo.nome} versão ${v.numero}`}
            onClick={() => abrir(arquivo, v)}
          >
            Abrir
          </button>
        )}
        <button
          type="button"
          className="botao-claro"
          aria-label={`Baixar ${arquivo.nome} versão ${v.numero}`}
          onClick={() => baixar(arquivo, v)}
        >
          Baixar
        </button>
      </span>
    )
  }

  return (
    <section className="bloco" aria-labelledby="t-arquivos">
      <h2 id="t-arquivos">Arquivos</h2>

      <div
        className={arrastando ? 'envio envio-ativo' : 'envio'}
        onDragOver={(e) => {
          e.preventDefault()
          setArrastando(true)
        }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => {
          e.preventDefault()
          setArrastando(false)
          enviar(Array.from(e.dataTransfer.files))
        }}
      >
        <button type="button" className="botao" onClick={() => entrada.current?.click()} disabled={enviando !== null}>
          Enviar arquivos
        </button>
        <span className="secundario">ou arraste para cá · até 50 MB cada</span>
        <input
          ref={entrada}
          type="file"
          multiple
          hidden
          aria-label="Arquivos para enviar"
          onChange={(e) => {
            const lista = Array.from(e.target.files ?? [])
            e.target.value = ''
            enviar(lista)
          }}
        />
      </div>

      {enviando && <p role="status">Enviando {enviando}...</p>}
      {errosEnvio.length > 0 && (
        <ul className="erros-envio" role="alert">
          {errosEnvio.map((e, i) => (
            <li key={i} className="erro-form">
              <strong>{e.nome}</strong>: {e.mensagem}
            </li>
          ))}
        </ul>
      )}
      {erroLink && (
        <p role="alert" className="erro-form">
          {erroLink}
        </p>
      )}

      {arquivos === null && !falhou && <p role="status">Carregando...</p>}
      {falhou && (
        <p role="alert" className="erro-form">
          {MSG_ERRO_GERAL}
        </p>
      )}
      {arquivos !== null && arquivos.length === 0 && <p className="secundario">Nenhum arquivo ainda</p>}

      {arquivos !== null && arquivos.length > 0 && (
        <ul className="arquivos" aria-label="Lista de arquivos">
          {arquivos.map((a) => {
            const atual = a.versoes[0]
            const aberto = expandidos.has(a.id)
            return (
              <li key={a.id} className="arquivo">
                <div className="arquivo-linha">
                  <div className="arquivo-info">
                    <span className="arquivo-nome">{a.nome}</span>
                    <span className="secundario">
                      <span className="etiqueta">v{a.versaoAtual} · atual</span> {tamanhoBR(atual.tamanho)} ·{' '}
                      {atual.enviadoPor.nome} · {dataHoraBR(atual.criadoEm)}
                    </span>
                  </div>
                  <div className="acoes">
                    {acoes(a, atual)}
                    {a.versoes.length > 1 && (
                      <button
                        type="button"
                        className="botao-claro"
                        aria-expanded={aberto}
                        onClick={() => alternar(a.id)}
                      >
                        Histórico ({a.versoes.length})
                      </button>
                    )}
                  </div>
                </div>
                {aberto && (
                  <ul className="historico" aria-label={`Versões de ${a.nome}`}>
                    {a.versoes.map((v) => (
                      <li key={v.numero}>
                        <span className="secundario">
                          v{v.numero}
                          {v.numero === a.versaoAtual && ' · atual'} · {tamanhoBR(v.tamanho)} · {v.enviadoPor.nome} ·{' '}
                          {dataHoraBR(v.criadoEm)}
                        </span>
                        {acoes(a, v)}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {visualizacao && (
        <div className="visualizacao" role="region" aria-label="Visualização">
          <div className="titulo-linha">
            <strong>{visualizacao.titulo}</strong>
            <button type="button" className="botao-claro" onClick={() => setVisualizacao(null)}>
              Fechar
            </button>
          </div>
          {visualizacao.imagem ? (
            <img src={visualizacao.url} alt={visualizacao.titulo} />
          ) : (
            <iframe src={visualizacao.url} title={visualizacao.titulo} />
          )}
        </div>
      )}
    </section>
  )
}
