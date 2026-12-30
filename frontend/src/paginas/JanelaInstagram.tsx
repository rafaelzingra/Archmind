import { useState, type FormEvent } from 'react'
import { chamar, errosDeCampo, MSG_ERRO_GERAL } from '../api'
import Campo from './Campo'
import { hojeISO } from './etapas'
import Janela from './Janela'
import {
  lerNumero,
  rotuloSemana,
  type CenaIg,
  type DadosInstagram,
  type Formato,
  type PublicacaoIg,
  type RoteiroIg,
} from './dadosInstagram'

export type Pedido =
  | { tipo: 'semana' }
  | { tipo: 'publicacao' }
  | { tipo: 'roteiro' }
  | { tipo: 'sugerir'; assunto: string }
  | { tipo: 'devolver-sugestao'; id: string }
  | { tipo: 'apagar-publicacao'; item: PublicacaoIg }
  | { tipo: 'apagar-roteiro'; item: RoteiroIg }

type Props = {
  pedido: Pedido
  dados: DadosInstagram
  aoSalvo: () => void | Promise<void>
  aoFechar: () => void
  aoNaoEncontrado: () => void | Promise<void>
}

const MSG_NUMERO = 'Informe um número inteiro de 0 a 999.999.999'

function Erro({ texto }: { texto: string }) {
  if (!texto) return null
  return (
    <p role="alert" className="erro-form">
      {texto}
    </p>
  )
}

function FormSemana({ dados, aoSalvo, aoFechar }: Pick<Props, 'dados' | 'aoSalvo' | 'aoFechar'>) {
  const semanas = dados.semanas
  const [inicio, setInicio] = useState(semanas[semanas.length - 1].inicio)
  const doInicio = (i: string) => semanas.find((s) => s.inicio === i) ?? semanas[semanas.length - 1]
  const texto = (n: number | null) => (n === null ? '' : String(n))
  const [valores, setValores] = useState(() => {
    const s = doInicio(inicio)
    return {
      visualizacoes: texto(s.visualizacoes),
      seguidores: texto(s.seguidores),
      interacoes: texto(s.interacoes),
      visitasPerfil: texto(s.visitasPerfil),
    }
  })
  const [erros, setErros] = useState<Record<string, string>>({})
  const [geral, setGeral] = useState('')
  const [enviando, setEnviando] = useState(false)

  function escolher(i: string) {
    const s = doInicio(i)
    setInicio(i)
    setErros({})
    setValores({
      visualizacoes: texto(s.visualizacoes),
      seguidores: texto(s.seguidores),
      interacoes: texto(s.interacoes),
      visitasPerfil: texto(s.visitasPerfil),
    })
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setGeral('')
    const novos: Record<string, string> = {}
    const corpo: Record<string, number | null> = {}
    for (const [chave, v] of Object.entries(valores)) {
      const n = lerNumero(v)
      if (n === 'invalido') {
        novos[chave] = MSG_NUMERO
        corpo[chave] = null
      } else corpo[chave] = n
    }
    if (Object.keys(novos).length === 0 && Object.values(corpo).every((n) => n === null)) {
      novos.visualizacoes = 'Informe ao menos um número'
    }
    setErros(novos)
    if (Object.keys(novos).length > 0) return
    setEnviando(true)
    const r = await chamar(`/api/instagram/semanas/${inicio}`, 'PUT', corpo)
    setEnviando(false)
    if (r.status === 200) await aoSalvo()
    else if (r.status === 400) {
      setErros(errosDeCampo(r))
      if (r.corpo?.campos?.inicio) setGeral(r.corpo.campos.inicio)
    } else setGeral(MSG_ERRO_GERAL)
  }

  const campo = (chave: keyof typeof valores, rotulo: string) => (
    <Campo
      rotulo={rotulo}
      inputMode="numeric"
      autoComplete="off"
      value={valores[chave]}
      erro={erros[chave]}
      onChange={(e) => setValores({ ...valores, [chave]: e.target.value })}
    />
  )

  return (
    <form className="janela-form" onSubmit={enviar} noValidate>
      <div className="campo">
        <label htmlFor="ig-semana">Semana</label>
        <select id="ig-semana" value={inicio} onChange={(e) => escolher(e.target.value)}>
          {semanas.map((s) => (
            <option key={s.inicio} value={s.inicio}>
              {rotuloSemana(s.inicio, s.fim)}
            </option>
          ))}
        </select>
      </div>
      {dados.conexao?.situacao === 'CONECTADA' && (
        <p className="secundario ig-aviso-meta">
          Com a conta conectada, valem os números da Meta; o que você digitar só aparece onde a Meta não trouxe.
        </p>
      )}
      {campo('visualizacoes', 'Visualizações')}
      {campo('seguidores', 'Seguidores')}
      {campo('interacoes', 'Interações')}
      {campo('visitasPerfil', 'Visitas ao perfil')}
      <p className="secundario">Todos são opcionais, mas informe ao menos um.</p>
      <Erro texto={geral} />
      <div className="acoes">
        <button type="submit" className="botao" disabled={enviando}>
          Salvar
        </button>
        <button type="button" className="botao-claro" onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

function FormPublicacao({ aoSalvo, aoFechar }: Pick<Props, 'aoSalvo' | 'aoFechar'>) {
  const hoje = hojeISO()
  const [titulo, setTitulo] = useState('')
  const [formato, setFormato] = useState<Formato>('VIDEO')
  const [data, setData] = useState(hoje)
  const [vis, setVis] = useState('')
  const [erros, setErros] = useState<Record<string, string>>({})
  const [geral, setGeral] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setGeral('')
    const n = lerNumero(vis)
    if (n === 'invalido' || n === null) {
      setErros({ visualizacoes: MSG_NUMERO })
      return
    }
    setErros({})
    setEnviando(true)
    const r = await chamar('/api/instagram/publicacoes', 'POST', {
      titulo,
      formato,
      publicadaEm: data,
      visualizacoes: n,
    })
    setEnviando(false)
    if (r.status === 201) await aoSalvo()
    else if (r.status === 400) setErros(errosDeCampo(r))
    else setGeral(MSG_ERRO_GERAL)
  }

  return (
    <form className="janela-form" onSubmit={enviar} noValidate>
      <Campo rotulo="Título" value={titulo} erro={erros.titulo} onChange={(e) => setTitulo(e.target.value)} />
      <div className="campo">
        <label htmlFor="ig-formato">Formato</label>
        <select id="ig-formato" value={formato} onChange={(e) => setFormato(e.target.value as Formato)}>
          <option value="VIDEO">Vídeo</option>
          <option value="CARROSSEL">Carrossel</option>
          <option value="FOTO">Foto</option>
        </select>
        {erros.formato && <p className="erro-campo">{erros.formato}</p>}
      </div>
      <Campo
        rotulo="Data"
        type="date"
        max={hoje}
        value={data}
        erro={erros.publicadaEm}
        onChange={(e) => setData(e.target.value)}
      />
      <Campo
        rotulo="Visualizações"
        inputMode="numeric"
        autoComplete="off"
        value={vis}
        erro={erros.visualizacoes}
        onChange={(e) => setVis(e.target.value)}
      />
      <Erro texto={geral} />
      <div className="acoes">
        <button type="submit" className="botao" disabled={enviando}>
          Salvar
        </button>
        <button type="button" className="botao-claro" onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

const MAX_CENAS = 12

function FormRoteiro({ aoSalvo, aoFechar }: Pick<Props, 'aoSalvo' | 'aoFechar'>) {
  const [titulo, setTitulo] = useState('')
  const [formato, setFormato] = useState('')
  const [cenas, setCenas] = useState<CenaIg[]>([{ quando: '', texto: '' }])
  const [erros, setErros] = useState<Record<string, string>>({})
  const [geral, setGeral] = useState('')
  const [enviando, setEnviando] = useState(false)

  function mudar(i: number, parte: Partial<CenaIg>) {
    setCenas(cenas.map((c, j) => (j === i ? { ...c, ...parte } : c)))
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setGeral('')
    setEnviando(true)
    const r = await chamar('/api/instagram/roteiros', 'POST', { titulo, formato, cenas })
    setEnviando(false)
    if (r.status === 201) await aoSalvo()
    else if (r.status === 400) setErros(errosDeCampo(r))
    else setGeral(MSG_ERRO_GERAL)
  }

  return (
    <form className="janela-form" onSubmit={enviar} noValidate>
      <Campo rotulo="Título" value={titulo} erro={erros.titulo} onChange={(e) => setTitulo(e.target.value)} />
      <Campo
        rotulo="Formato"
        placeholder="Vídeo de 30 segundos"
        value={formato}
        erro={erros.formato}
        onChange={(e) => setFormato(e.target.value)}
      />
      <fieldset className="ig-cenas">
        <legend>Cenas</legend>
        {cenas.map((c, i) => (
          <div key={i} className="ig-cena-form">
            <Campo
              rotulo={`Tempo da cena ${i + 1}`}
              placeholder="0 a 5 s"
              value={c.quando}
              erro={erros[`cenas.${i}.quando`]}
              onChange={(e) => mudar(i, { quando: e.target.value })}
            />
            <Campo
              rotulo={`Descrição da cena ${i + 1}`}
              value={c.texto}
              erro={erros[`cenas.${i}.texto`]}
              onChange={(e) => mudar(i, { texto: e.target.value })}
            />
            {cenas.length > 1 && (
              <button
                type="button"
                className="botao-claro"
                aria-label={`Remover cena ${i + 1}`}
                onClick={() => setCenas(cenas.filter((_, j) => j !== i))}
              >
                Remover
              </button>
            )}
          </div>
        ))}
        {erros.cenas && <p className="erro-campo">{erros.cenas}</p>}
        <button
          type="button"
          className="botao-claro"
          disabled={cenas.length >= MAX_CENAS}
          onClick={() => setCenas([...cenas, { quando: '', texto: '' }])}
        >
          Adicionar cena
        </button>
      </fieldset>
      <Erro texto={geral} />
      <div className="acoes">
        <button type="submit" className="botao" disabled={enviando}>
          Salvar
        </button>
        <button type="button" className="botao-claro" onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

function Apagar({
  pergunta,
  url,
  aoSalvo,
  aoFechar,
  aoNaoEncontrado,
}: { pergunta: string; url: string } & Pick<Props, 'aoSalvo' | 'aoFechar' | 'aoNaoEncontrado'>) {
  const [geral, setGeral] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function apagar() {
    setEnviando(true)
    const r = await chamar(url, 'DELETE')
    setEnviando(false)
    if (r.status === 204) await aoSalvo()
    else if (r.status === 404) await aoNaoEncontrado()
    else setGeral(MSG_ERRO_GERAL)
  }

  return (
    <div className="janela-form">
      <p>{pergunta}</p>
      <Erro texto={geral} />
      <div className="acoes">
        <button type="button" className="botao" disabled={enviando} onClick={apagar}>
          Apagar
        </button>
        <button type="button" className="botao-claro" autoFocus onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </div>
  )
}

function FormSugerir({ assunto: inicial, aoSalvo, aoFechar }: { assunto: string } & Pick<Props, 'aoSalvo' | 'aoFechar'>) {
  const [assunto, setAssunto] = useState(inicial)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (assunto.trim().length > 300) return setErro('Escreva até 300 caracteres')
    setErro('')
    setEnviando(true)
    const r = await chamar('/api/instagram/sugestoes', 'POST', { assunto: assunto.trim() })
    setEnviando(false)
    if (r.status === 201) await aoSalvo()
    else if (r.status === 409) await aoSalvo() // já havia um pedido: a tela mostra o dele
    else if (r.status === 400) setErro(errosDeCampo(r).assunto ?? MSG_ERRO_GERAL)
    else setErro(MSG_ERRO_GERAL)
  }

  return (
    <form className="janela-form" onSubmit={enviar} noValidate>
      <div className="campo">
        <label htmlFor="ig-assunto">Assunto (opcional)</label>
        <textarea
          id="ig-assunto"
          rows={3}
          value={assunto}
          aria-invalid={erro ? true : undefined}
          onChange={(e) => setAssunto(e.target.value)}
          placeholder="Ex.: cozinhas pequenas, ou deixe em branco"
        />
      </div>
      <p className="secundario">O agente usa os seus projetos, sem nome de cliente, e os números que você informou.</p>
      <Erro texto={erro} />
      <div className="acoes">
        <button type="submit" className="botao" disabled={enviando}>
          Pedir ideias
        </button>
        <button type="button" className="botao-claro" onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

function FormDevolverSugestao({ id, aoSalvo, aoFechar, aoNaoEncontrado }: { id: string } & Pick<Props, 'aoSalvo' | 'aoFechar' | 'aoNaoEncontrado'>) {
  const [comentario, setComentario] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!comentario.trim()) return setErro('Escreva o que o agente deve mudar')
    setErro('')
    setEnviando(true)
    const r = await chamar(`/api/instagram/sugestoes/${id}/devolver`, 'POST', { comentario })
    setEnviando(false)
    if (r.status === 200) await aoSalvo()
    else if (r.status === 404 || r.status === 409) await aoNaoEncontrado()
    else if (r.status === 400) setErro(errosDeCampo(r).comentario ?? MSG_ERRO_GERAL)
    else setErro(MSG_ERRO_GERAL)
  }

  return (
    <form className="janela-form" onSubmit={enviar} noValidate>
      <div className="campo">
        <label htmlFor="ig-comentario">O que o agente deve mudar</label>
        <textarea
          id="ig-comentario"
          rows={3}
          maxLength={4000}
          value={comentario}
          aria-invalid={erro ? true : undefined}
          onChange={(e) => setComentario(e.target.value)}
          placeholder="Ex.: menos técnico, e uma ideia só de bastidor"
        />
      </div>
      <Erro texto={erro} />
      <div className="acoes">
        <button type="submit" className="botao" disabled={enviando}>
          Devolver
        </button>
        <button type="button" className="botao-claro" onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

// Janelas da área Instagram: números da semana, publicação, roteiro e confirmação de apagar.
export default function JanelaInstagram({ pedido, dados, aoSalvo, aoFechar, aoNaoEncontrado }: Props) {
  switch (pedido.tipo) {
    case 'semana':
      return (
        <Janela titulo="Informar números da semana" aoFechar={aoFechar}>
          <FormSemana dados={dados} aoSalvo={aoSalvo} aoFechar={aoFechar} />
        </Janela>
      )
    case 'publicacao':
      return (
        <Janela titulo="Informar publicação" aoFechar={aoFechar}>
          <FormPublicacao aoSalvo={aoSalvo} aoFechar={aoFechar} />
        </Janela>
      )
    case 'roteiro':
      return (
        <Janela titulo="Novo roteiro" aoFechar={aoFechar}>
          <FormRoteiro aoSalvo={aoSalvo} aoFechar={aoFechar} />
        </Janela>
      )
    case 'sugerir':
      return (
        <Janela titulo="Sugerir roteiros" aoFechar={aoFechar}>
          <FormSugerir assunto={pedido.assunto} aoSalvo={aoSalvo} aoFechar={aoFechar} />
        </Janela>
      )
    case 'devolver-sugestao':
      return (
        <Janela titulo="Devolver ao agente" aoFechar={aoFechar}>
          <FormDevolverSugestao id={pedido.id} aoSalvo={aoSalvo} aoFechar={aoFechar} aoNaoEncontrado={aoNaoEncontrado} />
        </Janela>
      )
    case 'apagar-publicacao':
      return (
        <Janela titulo="Apagar publicação" aoFechar={aoFechar}>
          <Apagar
            pergunta={`Apagar a publicação "${pedido.item.titulo}"?`}
            url={`/api/instagram/publicacoes/${pedido.item.id}`}
            aoSalvo={aoSalvo}
            aoFechar={aoFechar}
            aoNaoEncontrado={aoNaoEncontrado}
          />
        </Janela>
      )
    case 'apagar-roteiro':
      return (
        <Janela titulo="Apagar roteiro" aoFechar={aoFechar}>
          <Apagar
            pergunta={`Apagar o roteiro "${pedido.item.titulo}"? A tarefa já criada continua em Tarefas.`}
            url={`/api/instagram/roteiros/${pedido.item.id}`}
            aoSalvo={aoSalvo}
            aoFechar={aoFechar}
            aoNaoEncontrado={aoNaoEncontrado}
          />
        </Janela>
      )
  }
}
