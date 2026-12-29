import { useState, type FormEvent } from 'react'
import { chamar, enviarFormulario, errosDeCampo, MSG_ERRO_GERAL } from '../api'
import {
  dataDoRegistro,
  erroArquivo,
  erroNumero,
  PORTAL_NACIONAL,
  textoServico,
} from './dadosNota'
import { reais, type Conta } from './dinheiro'
import Janela from './Janela'
import { dizer } from './Recado'

type Props = {
  conta: Conta
  aoMudou: () => void | Promise<void> // 404 ou 409: a lista recarrega
  aoAtualizar: () => void | Promise<void> // registrou ou desfez: a lista recarrega
  aoFechar: () => void
}

function Dado({ rotulo, valor, copiar }: { rotulo: string; valor: string; copiar: boolean }) {
  async function copiarValor() {
    try {
      await navigator.clipboard.writeText(valor)
    } catch {
      // sem permissão de área de transferência: o texto continua na tela para copiar à mão
    }
    dizer('Copiado')
  }
  return (
    <div className="nota-dado">
      <div>
        <dt className="secundario">{rotulo}</dt>
        <dd>{valor}</dd>
      </div>
      {copiar && (
        <button type="button" className="botao-claro" aria-label={`Copiar ${rotulo.toLowerCase()}`} onClick={copiarValor}>
          Copiar
        </button>
      )}
    </div>
  )
}

function Dados({ conta, copiar }: { conta: Conta; copiar: boolean }) {
  return (
    <dl className="nota-dados">
      <Dado rotulo="Cliente" valor={conta.nome} copiar={copiar} />
      <Dado rotulo="Serviço" valor={textoServico(conta)} copiar={copiar} />
      <Dado rotulo="Valor" valor={reais(conta.valorCentavos)} copiar={copiar} />
    </dl>
  )
}

function Emitir({ conta, aoMudou, aoAtualizar, aoFechar }: Props) {
  const [numero, setNumero] = useState('')
  const [pdf, setPdf] = useState<File | null>(null)
  const [erros, setErros] = useState<Record<string, string>>({})
  const [geral, setGeral] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function registrar(e: FormEvent) {
    e.preventDefault()
    setGeral('')
    const novos: Record<string, string> = {}
    const en = erroNumero(numero)
    if (en) novos.numero = en
    const ea = erroArquivo(pdf)
    if (ea) novos.pdf = ea
    setErros(novos)
    if (Object.keys(novos).length > 0) return
    const dados = new FormData()
    dados.append('numero', numero.trim())
    if (pdf) dados.append('pdf', pdf, pdf.name)
    setEnviando(true)
    const r = await enviarFormulario(`/api/contas/${conta.id}/nota`, dados)
    setEnviando(false)
    if (r.status === 201) {
      dizer('Nota registrada')
      await aoAtualizar()
    } else if (r.status === 400) setErros(errosDeCampo(r))
    else if (r.status === 404 || r.status === 409) await aoMudou()
    else setGeral(MSG_ERRO_GERAL)
  }

  return (
    <>
      <p className="nota-aviso">
        O Archmind não emite a nota. Emita no site da prefeitura ou no portal nacional e volte aqui para registrar o
        número.{' '}
        <a href={PORTAL_NACIONAL} target="_blank" rel="noopener noreferrer">
          Portal nacional
        </a>
      </p>
      <Dados conta={conta} copiar />
      <form className="janela-form" onSubmit={registrar} noValidate>
        <div className="campo">
          <label htmlFor="nota-numero">Número da nota</label>
          <input
            id="nota-numero"
            autoComplete="off"
            value={numero}
            aria-invalid={erros.numero ? true : undefined}
            onChange={(e) => setNumero(e.target.value)}
          />
          {erros.numero && <p className="erro-campo">{erros.numero}</p>}
        </div>
        <div className="campo">
          <label htmlFor="nota-pdf">PDF da nota (opcional)</label>
          <input
            id="nota-pdf"
            type="file"
            accept=".pdf,application/pdf"
            aria-invalid={erros.pdf ? true : undefined}
            onChange={(e) => setPdf(e.target.files?.[0] ?? null)}
          />
          {erros.pdf && <p className="erro-campo">{erros.pdf}</p>}
        </div>
        {geral && (
          <p role="alert" className="erro-form">
            {geral}
          </p>
        )}
        <div className="acoes">
          <button type="submit" className="botao" disabled={enviando}>
            Registrar nota
          </button>
          <button type="button" className="botao-claro" onClick={aoFechar}>
            Cancelar
          </button>
        </div>
      </form>
    </>
  )
}

function Ver({ conta, aoMudou, aoAtualizar }: Omit<Props, 'aoFechar'>) {
  const nota = conta.nota!
  const [geral, setGeral] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function abrirPdf() {
    setGeral('')
    // a aba abre no clique (Safari bloqueia window.open depois de um await) e recebe o link depois
    const aba = window.open('', '_blank')
    if (aba) aba.opener = null
    setOcupado(true)
    const r = await chamar(`/api/contas/${conta.id}/nota/pdf/link`)
    setOcupado(false)
    if (r.status === 200 && r.corpo?.url) {
      if (aba) aba.location.href = r.corpo.url
      else window.location.assign(r.corpo.url)
      return
    }
    aba?.close()
    if (r.status === 404) await aoMudou()
    else setGeral(MSG_ERRO_GERAL)
  }

  async function desfazer() {
    if (!window.confirm('Desfazer o registro desta nota? O número e o PDF saem do Archmind.')) return
    setGeral('')
    setOcupado(true)
    const r = await chamar(`/api/contas/${conta.id}/nota`, 'DELETE')
    setOcupado(false)
    if (r.status === 204) {
      dizer('Registro da nota desfeito')
      await aoAtualizar()
    } else if (r.status === 404) await aoMudou()
    else setGeral(MSG_ERRO_GERAL)
  }

  return (
    <>
      <Dados conta={conta} copiar={false} />
      <dl className="nota-dados">
        <div className="nota-dado">
          <div>
            <dt className="secundario">Número da nota</dt>
            <dd>{nota.numero}</dd>
          </div>
        </div>
        <div className="nota-dado">
          <div>
            <dt className="secundario">Registrada em</dt>
            <dd>{dataDoRegistro(nota.registradaEm)}</dd>
          </div>
        </div>
      </dl>
      {geral && (
        <p role="alert" className="erro-form">
          {geral}
        </p>
      )}
      <div className="acoes">
        {nota.temPdf && (
          <button type="button" className="botao" disabled={ocupado} onClick={abrirPdf}>
            Abrir PDF
          </button>
        )}
        <button type="button" className="botao-claro" disabled={ocupado} onClick={desfazer}>
          Desfazer registro
        </button>
      </div>
    </>
  )
}

// Janela da nota fiscal: emitir (dados, aviso, número e PDF) ou ver a nota registrada.
export default function JanelaNota({ conta, aoMudou, aoAtualizar, aoFechar }: Props) {
  return (
    <Janela titulo={conta.nota ? 'Nota fiscal' : 'Emitir nota fiscal'} aoFechar={aoFechar}>
      <div className="janela-form nota-janela">
        {conta.nota ? (
          <Ver conta={conta} aoMudou={aoMudou} aoAtualizar={aoAtualizar} />
        ) : (
          <Emitir conta={conta} aoMudou={aoMudou} aoAtualizar={aoAtualizar} aoFechar={aoFechar} />
        )}
      </div>
    </Janela>
  )
}
