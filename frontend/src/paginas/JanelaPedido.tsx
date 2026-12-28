import { useState, type FormEvent } from 'react'
import { errosDeCampo, MSG_ERRO_GERAL, type Resposta } from '../api'
import { numeroBR } from '../numero'
import Campo from './Campo'
import { DESCRICAO_PEDIDO, TITULO_PEDIDO } from './dadosNovo'
import Janela from './Janela'
import { CANAIS, MSG_MUDOU, ROTULO_CANAL, type Canal, type Cotacao } from './pedidos'

type Agir = (url: string, metodo: string, corpo?: unknown) => Promise<Resposta>

const vazioSeReservado = (t: string | null, reservado: string) => (t === null || t === reservado ? '' : t)

// Janela "Editar" do pedido: só envia o que mudou.
export default function JanelaPedido({
  c,
  agir,
  aoFechar,
  aoSalvar,
}: {
  c: Cotacao
  agir: Agir
  aoFechar: () => void
  aoSalvar: (c: Cotacao) => void
}) {
  const inicial = {
    titulo: vazioSeReservado(c.titulo, TITULO_PEDIDO),
    descricao: vazioSeReservado(c.descricao, DESCRICAO_PEDIDO),
    area: c.areaM2 === null ? '' : String(c.areaM2).replace('.', ','),
    inicio: c.inicioDesejado ?? '',
    contato: c.contatoPreferido ?? '',
    email: c.solicitante.email ?? '',
    telefone: c.solicitante.telefone ?? '',
  }
  const [v, setV] = useState({ ...inicial, canal: c.canal as Canal })
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  const mudou = (k: keyof typeof inicial) => v[k].trim() !== inicial[k].trim()

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    const corpo: Record<string, unknown> = {}
    const falhas: Record<string, string> = {}
    if (mudou('titulo') && v.titulo.trim()) corpo.titulo = v.titulo.trim()
    if (mudou('titulo') && !v.titulo.trim()) falhas.titulo = 'Informe o título do pedido (até 120 caracteres)'
    if (mudou('descricao')) corpo.descricao = v.descricao.trim() || null
    if (mudou('area')) {
      const n = v.area.trim() === '' ? null : numeroBR(v.area)
      if (v.area.trim() !== '' && n === null) falhas.areaM2 = 'Informe uma área maior que zero, com até 2 casas decimais'
      else corpo.areaM2 = n
    }
    if (mudou('inicio')) corpo.inicioDesejado = v.inicio.trim() || null
    if (mudou('contato')) corpo.contatoPreferido = v.contato.trim() || null
    if (v.canal !== c.canal) corpo.canal = v.canal
    const sol: Record<string, unknown> = {}
    if (mudou('email')) sol.email = v.email.trim() || null
    if (mudou('telefone')) sol.telefone = v.telefone.trim() || null
    if (Object.keys(sol).length > 0) corpo.solicitante = sol
    setCampos(falhas)
    if (Object.keys(falhas).length > 0) return
    if (Object.keys(corpo).length === 0) {
      aoFechar()
      return
    }
    setEnviando(true)
    const r = await agir(`/api/cotacoes/${c.id}`, 'PUT', corpo)
    setEnviando(false)
    if (r.status === 200) aoSalvar(r.corpo)
    else if (r.status === 400) setCampos(errosDeCampo(r))
    else if (r.status === 409) setErro(MSG_MUDOU)
    else if (r.status === 404) setErro('Pedido não encontrado')
    else setErro(MSG_ERRO_GERAL)
  }

  const set = (k: keyof typeof inicial) => (ev: { target: { value: string } }) =>
    setV((antes) => ({ ...antes, [k]: ev.target.value }))

  return (
    <Janela titulo="Editar pedido" apoio={c.solicitante.nome} aoFechar={aoFechar}>
      <form onSubmit={enviar} noValidate className="form-pedido">
        <Campo rotulo="Assunto" placeholder="A definir" value={v.titulo} onChange={set('titulo')} erro={campos.titulo} />
        <div className="campo">
          <label htmlFor="pedido-mensagem">Mensagem</label>
          <textarea
            id="pedido-mensagem"
            rows={4}
            placeholder="A definir"
            value={v.descricao}
            onChange={set('descricao')}
            aria-invalid={campos.descricao ? true : undefined}
          />
          {campos.descricao && <p className="erro-campo">{campos.descricao}</p>}
        </div>
        <Campo rotulo="Área (m²)" inputMode="decimal" placeholder="A definir" value={v.area} onChange={set('area')} erro={campos.areaM2} />
        <Campo rotulo="Início desejado" placeholder="A definir" value={v.inicio} onChange={set('inicio')} erro={campos.inicioDesejado} />
        <Campo rotulo="Contato preferido" placeholder="A definir" value={v.contato} onChange={set('contato')} erro={campos.contatoPreferido} />
        <div className="campo">
          <label htmlFor="pedido-canal">Canal</label>
          <select
            id="pedido-canal"
            value={v.canal}
            onChange={(ev) => setV((antes) => ({ ...antes, canal: ev.target.value as Canal }))}
          >
            {CANAIS.map((k) => (
              <option key={k} value={k}>
                {ROTULO_CANAL[k]}
              </option>
            ))}
          </select>
          {campos.canal && <p className="erro-campo">{campos.canal}</p>}
        </div>
        <Campo rotulo="E-mail" type="email" value={v.email} onChange={set('email')} erro={campos.solicitanteEmail} />
        <Campo rotulo="Telefone" value={v.telefone} onChange={set('telefone')} erro={campos.solicitanteTelefone} />
        {erro && (
          <p role="alert" className="erro-form">
            {erro}
          </p>
        )}
        <div className="acoes">
          <button type="submit" className="botao" disabled={enviando}>
            Salvar
          </button>
          <button type="button" className="botao-claro" onClick={aoFechar}>
            Cancelar
          </button>
        </div>
      </form>
    </Janela>
  )
}
