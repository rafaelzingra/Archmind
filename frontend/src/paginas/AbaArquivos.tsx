import { useRef, useState } from 'react'
import { chamar, enviarArquivo, MSG_ERRO_GERAL } from '../api'
import { agente } from './dadosEstudio'
import type { Projeto } from './etapas'
import Janela from './Janela'
import { useSessao } from '../sessao'
import {
  dataHoraBR,
  enviouQuando,
  extensaoDe,
  LIMITE_BYTES,
  semExtensao,
  tamanhoBR,
  useArquivos,
  type Arquivo,
  type Versao,
} from './arquivos'

type ErroEnvio = { nome: string; mensagem: string }
type Visualizacao = { arquivo: Arquivo; versao: Versao; url: string | null; carregando: boolean; falhou: boolean }

const IMAGENS = ['png', 'jpg', 'jpeg']

function mensagemDeEnvio(status: number, erro?: string): string {
  if (status === 413 || erro === 'arquivo_grande') return 'Arquivo maior que 50 MB'
  if (erro === 'arquivo_vazio') return 'Arquivo vazio'
  if (erro === 'nome_invalido') return 'Nome de arquivo inválido (até 200 caracteres, sem barras)'
  return MSG_ERRO_GERAL
}

export default function AbaArquivos({
  projeto,
  aoMudarProjeto,
}: {
  projeto: Projeto
  aoMudarProjeto: (p: Projeto) => void
}) {
  const projetoId = projeto.id
  const somenteLeitura = Boolean(projeto.arquivadoEm)
  const { estado } = useSessao()
  const euId = estado.fase === 'logado' ? estado.usuario.id : null
  const { arquivos, falhou, atualizar } = useArquivos(projetoId)
  const [enviando, setEnviando] = useState<string | null>(null)
  const [errosEnvio, setErrosEnvio] = useState<ErroEnvio[]>([])
  const [visualizacao, setVisualizacao] = useState<Visualizacao | null>(null)
  const [erroLink, setErroLink] = useState('')
  const [erroPlanta, setErroPlanta] = useState('')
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
    setErroLink('')
    if (!v.abreNaTela) {
      setVisualizacao({ arquivo, versao: v, url: null, carregando: false, falhou: false })
      return
    }
    setVisualizacao({ arquivo, versao: v, url: null, carregando: true, falhou: false })
    const link = await pedirLink(arquivo, v)
    setErroLink('')
    setVisualizacao((atual) =>
      atual && atual.arquivo.id === arquivo.id && atual.versao.numero === v.numero
        ? { ...atual, url: link?.url ?? null, carregando: false, falhou: !link }
        : atual,
    )
  }

  async function mudarPlanta(arquivoId: string | null) {
    setErroPlanta('')
    const r = await chamar(`/api/projetos/${encodeURIComponent(projetoId)}`, 'PUT', { plantaArquivoId: arquivoId })
    if (r.status === 200) aoMudarProjeto(r.corpo)
    else setErroPlanta(MSG_ERRO_GERAL)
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

  const quem = (v: Versao) => (v.agente && agente(v.agente)?.trabalho) || (v.enviadoPor.id === euId ? 'Você' : v.enviadoPor.nome)
  const aberta = visualizacao && {
    ...visualizacao,
    // a lista muda sozinha: o histórico da janela acompanha
    arquivo: arquivos?.find((a) => a.id === visualizacao.arquivo.id) ?? visualizacao.arquivo,
  }

  return (
    <section
      className={arrastando ? 'bloco secao-projeto aba-arquivos envio-ativo' : 'bloco secao-projeto aba-arquivos'}
      aria-label="Arquivos"
      onDragOver={(e) => {
        e.preventDefault()
        if (!somenteLeitura) setArrastando(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setArrastando(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setArrastando(false)
        if (!somenteLeitura) void enviar(Array.from(e.dataTransfer.files))
      }}
    >
      {!somenteLeitura && (
        <div className="secao-topo">
          <span className="secundario" role="status">
            {enviando && `Enviando ${enviando}...`}
          </span>
          <button
            type="button"
            className="botao-claro"
            title="Ou arraste os arquivos para cá. Até 50 MB cada"
            onClick={() => entrada.current?.click()}
            disabled={enviando !== null}
          >
            Enviar arquivo
          </button>
          <input
            ref={entrada}
            type="file"
            multiple
            hidden
            aria-label="Arquivos para enviar"
            onChange={(e) => {
              const lista = Array.from(e.target.files ?? [])
              e.target.value = ''
              void enviar(lista)
            }}
          />
        </div>
      )}

      {errosEnvio.length > 0 && (
        <ul className="erros-envio" role="alert">
          {errosEnvio.map((e, i) => (
            <li key={i} className="erro-form">
              <strong>{e.nome}</strong>: {e.mensagem}
            </li>
          ))}
        </ul>
      )}
      {arquivos === null && !falhou && <p role="status">Carregando...</p>}
      {falhou && (
        <p role="alert" className="erro-form">
          {MSG_ERRO_GERAL}
        </p>
      )}
      {arquivos !== null && arquivos.length === 0 && <p className="secundario">Nenhum arquivo ainda. Envie o primeiro.</p>}

      {arquivos !== null && arquivos.length > 0 && (
        <ul className="arquivos" aria-label="Lista de arquivos">
          {arquivos.map((a) => {
            const atual = a.versoes[0]
            return (
              <li key={a.id} className="arquivo">
                <span className="arquivo-ext">{extensaoDe(a.nome).toUpperCase()}</span>
                <span className="arquivo-info">
                  <strong>{semExtensao(a.nome)}</strong>
                  <span className="secundario">
                    {quem(atual)} {enviouQuando(atual.criadoEm)}
                  </span>
                </span>
                <span className="secundario">Versão {a.versaoAtual}</span>
                <button
                  type="button"
                  className="botao-claro"
                  aria-label={`Abrir ${a.nome}`}
                  onClick={() => abrir(a, atual)}
                >
                  Abrir
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {aberta && (
        <Janela
          titulo={semExtensao(aberta.arquivo.nome)}
          apoio={`Versão ${aberta.versao.numero}. ${quem(aberta.versao)} ${enviouQuando(aberta.versao.criadoEm)}`}
          aoFechar={() => {
            setVisualizacao(null)
            setErroLink('')
            setErroPlanta('')
          }}
        >
          <div className="visualizacao">
            {aberta.carregando && <p role="status">Carregando...</p>}
            {aberta.falhou && (
              <p role="alert" className="erro-form">
                {MSG_ERRO_GERAL}
              </p>
            )}
            {aberta.url &&
              (extensaoDe(aberta.arquivo.nome) === 'pdf' ? (
                <iframe src={aberta.url} title={`Prévia de ${aberta.arquivo.nome}`} />
              ) : (
                <img src={aberta.url} alt={`Prévia de ${aberta.arquivo.nome}`} />
              ))}
            {!aberta.versao.abreNaTela && (
              <p>Este formato abre no seu programa de desenho. Baixe o arquivo para editar.</p>
            )}
            {(erroPlanta || erroLink) && (
              <p role="alert" className="erro-form">
                {erroPlanta || erroLink}
              </p>
            )}
            <div className="acoes">
              <button type="button" className="botao" onClick={() => baixar(aberta.arquivo, aberta.versao)}>
                Baixar
              </button>
              {!somenteLeitura &&
                IMAGENS.includes(extensaoDe(aberta.arquivo.nome)) &&
                (projeto.planta?.arquivoId === aberta.arquivo.id ? (
                  <button type="button" className="botao-claro" onClick={() => mudarPlanta(null)}>
                    Remover planta
                  </button>
                ) : (
                  <button type="button" className="botao-claro" onClick={() => mudarPlanta(aberta.arquivo.id)}>
                    Usar como planta
                  </button>
                ))}
            </div>
            {aberta.arquivo.versoes.length > 1 && (
              <details className="historico-versoes">
                <summary>Versões anteriores</summary>
                <ul className="historico" aria-label={`Versões de ${aberta.arquivo.nome}`}>
                  {aberta.arquivo.versoes.map((v) => (
                    <li key={v.numero}>
                      <span className="secundario">
                        Versão {v.numero}
                        {v.numero === aberta.arquivo.versaoAtual && ' (atual)'} · {tamanhoBR(v.tamanho)} · {quem(v)} ·{' '}
                        {dataHoraBR(v.criadoEm)}
                      </span>
                      <button
                        type="button"
                        className="botao-claro"
                        aria-label={`Abrir versão ${v.numero}`}
                        disabled={v.numero === aberta.versao.numero}
                        onClick={() => abrir(aberta.arquivo, v)}
                      >
                        Abrir
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </Janela>
      )}
    </section>
  )
}
