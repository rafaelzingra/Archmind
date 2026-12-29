import { useEffect, useState, type FormEvent } from 'react'
import { useLocation } from 'react-router'
import { chamar, errosDeCampo, MSG_ERRO_GERAL } from '../api'
import { useSessao } from '../sessao'
import Campo from './Campo'
import {
  destinoDe,
  envioDe,
  errosDoServidor,
  opcaoPadrao,
  opcoesDoPapel,
  projetoDaRota,
  ROTULO_NOVO,
  validar,
  valoresIniciais,
  type Repeticao,
  type TipoNovo,
  type Valores,
} from './dadosNovo'
import { hojeISO } from './etapas'
import Janela from './Janela'
import { ROTULO_TIPO, TIPOS } from './semana'

type Projeto = { id: string; nome: string }

export default function Novo({
  aoFechar,
  aoSalvar,
  tipoInicial,
}: {
  aoFechar: () => void
  aoSalvar: (destino: string) => void
  tipoInicial?: TipoNovo
}) {
  const { estado } = useSessao()
  const { pathname } = useLocation()
  const papel = estado.fase === 'logado' ? estado.usuario.papel : 'EQUIPE'

  const [tipo, setTipo] = useState<TipoNovo>(() => tipoInicial ?? opcaoPadrao(pathname, papel))
  const [v, setV] = useState<Valores>(() => valoresIniciais(hojeISO(), projetoDaRota(pathname)))
  const [projetos, setProjetos] = useState<Projeto[]>([])
  const [semProjetos, setSemProjetos] = useState(false)
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    let ativo = true
    void chamar('/api/projetos').then((r) => {
      if (!ativo) return
      if (r.status === 200 && Array.isArray(r.corpo)) setProjetos(r.corpo)
      else setSemProjetos(true)
    })
    return () => {
      ativo = false
    }
  }, [])

  const muda = (k: keyof Valores) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: e.target.value }))

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    const locais = validar(tipo, v)
    setCampos(locais)
    if (Object.keys(locais).length) return
    const { url, corpo } = envioDe(tipo, v)
    setEnviando(true)
    const r = await chamar(url, 'POST', corpo)
    setEnviando(false)
    if (r.status === 201) aoSalvar(destinoDe(tipo, r.corpo))
    else if (r.status === 400) setCampos(errosDoServidor(errosDeCampo(r)))
    else if (r.status === 404) setCampos({ projetoId: 'Escolha um projeto válido' })
    else if (r.status === 409) setCampos({ nome: 'Esse pedido já foi registrado' })
    else setErro(MSG_ERRO_GERAL)
  }

  const seletorProjeto = (
    <div className="campo">
      <label htmlFor="novo-projeto">Projeto</label>
      <select id="novo-projeto" value={v.projetoId} onChange={muda('projetoId')}>
        <option value="">Nenhum, é do escritório</option>
        {projetos.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nome}
          </option>
        ))}
      </select>
      {campos.projetoId && <p className="erro-campo">{campos.projetoId}</p>}
    </div>
  )

  return (
    <Janela titulo="Novo" aoFechar={aoFechar}>
      <form onSubmit={enviar} noValidate>
        <div className="campo">
          <label htmlFor="novo-tipo">O que é</label>
          <select
            id="novo-tipo"
            value={tipo}
            onChange={(e) => {
              setTipo(e.target.value as TipoNovo)
              setCampos({})
              setErro('')
            }}
          >
            {opcoesDoPapel(papel).map((t) => (
              <option key={t} value={t}>
                {ROTULO_NOVO[t]}
              </option>
            ))}
          </select>
        </div>

        {tipo === 'TAREFA' && (
          <>
            <Campo rotulo="O que precisa ser feito" value={v.titulo} onChange={muda('titulo')} erro={campos.titulo} />
            <Campo rotulo="Dia" type="date" value={v.dia} onChange={muda('dia')} erro={campos.dia} />
            {seletorProjeto}
          </>
        )}

        {tipo === 'COMPROMISSO' && (
          <>
            <Campo rotulo="Com quem ou sobre o quê" value={v.titulo} onChange={muda('titulo')} erro={campos.titulo} />
            <div className="linha-campos">
              <Campo rotulo="Dia" type="date" value={v.dia} onChange={muda('dia')} erro={campos.dia} />
              <Campo rotulo="Hora" type="time" value={v.hora} onChange={muda('hora')} erro={campos.hora} />
              <div className="campo">
                <label htmlFor="novo-tipo-comp">Tipo</label>
                <select id="novo-tipo-comp" value={v.tipoCompromisso} onChange={muda('tipoCompromisso')}>
                  {TIPOS.map((t) => (
                    <option key={t} value={t}>
                      {ROTULO_TIPO[t]}
                    </option>
                  ))}
                </select>
                {campos.tipo && <p className="erro-campo">{campos.tipo}</p>}
              </div>
            </div>
            <Campo rotulo="Local (opcional)" value={v.local} onChange={muda('local')} erro={campos.local} />
            {seletorProjeto}
          </>
        )}

        {tipo === 'PEDIDO' && (
          <Campo rotulo="Nome de quem pediu" value={v.nome} onChange={muda('nome')} erro={campos.nome} />
        )}

        {tipo === 'CONTA' && (
          <>
            <Campo
              rotulo={v.tipoConta === 'RECEBER' ? 'De quem' : 'Para quem'}
              value={v.contraparte}
              onChange={muda('contraparte')}
              erro={campos.contraparte}
            />
            <Campo rotulo="Do que se trata" value={v.descricao} onChange={muda('descricao')} erro={campos.descricao} />
            <div className="linha-campos">
              <div className="campo">
                <label htmlFor="novo-tipo-conta">Tipo</label>
                <select id="novo-tipo-conta" value={v.tipoConta} onChange={muda('tipoConta')}>
                  <option value="PAGAR">A pagar</option>
                  <option value="RECEBER">A receber</option>
                </select>
              </div>
              <Campo
                rotulo="Valor em reais"
                inputMode="decimal"
                placeholder="0,00"
                value={v.valor}
                onChange={muda('valor')}
                erro={campos.valor}
              />
              <Campo rotulo="Vence em" type="date" value={v.vencimento} onChange={muda('vencimento')} erro={campos.vencimento} />
            </div>
            <div className="linha-campos">
              <div className="campo">
                <label htmlFor="novo-repeticao">Repetição</label>
                <select
                  id="novo-repeticao"
                  value={v.repeticao}
                  onChange={(e) => setV((x) => ({ ...x, repeticao: e.target.value as Repeticao }))}
                >
                  <option value="UNICA">Conta única</option>
                  <option value="PARCELADA">Parcelado</option>
                  <option value="MENSAL">Todo mês</option>
                </select>
                {campos.repeticao && <p className="erro-campo">{campos.repeticao}</p>}
              </div>
              {v.repeticao !== 'UNICA' && (
                <Campo
                  rotulo={v.repeticao === 'PARCELADA' ? 'Quantidade de parcelas' : 'Quantidade de meses'}
                  inputMode="numeric"
                  value={v.quantidade}
                  onChange={muda('quantidade')}
                  erro={campos.quantidade}
                />
              )}
            </div>
            {seletorProjeto}
          </>
        )}

        {tipo !== 'PEDIDO' && semProjetos && (
          <p role="status" className="secundario">
            Não foi possível carregar os projetos
          </p>
        )}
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
