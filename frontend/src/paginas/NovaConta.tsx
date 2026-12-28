import { useState, type FormEvent } from 'react'
import { chamar, errosDeCampo, MSG_ERRO_GERAL } from '../api'
import { hojeISO } from './etapas'
import Campo from './Campo'
import { centavosDe, type Conta } from './dinheiro'

type Projeto = { id: string; nome: string }
type Modo = 'UNICA' | 'PARCELADA' | 'MENSAL'

export default function NovaConta({
  projetos,
  aoCriar,
  aoCancelar,
}: {
  projetos: Projeto[]
  aoCriar: (criadas: Conta[]) => void
  aoCancelar: () => void
}) {
  const [tipo, setTipo] = useState('RECEBER')
  const [descricao, setDescricao] = useState('')
  const [valor, setValor] = useState('')
  const [vencimento, setVencimento] = useState(hojeISO())
  const [projetoId, setProjetoId] = useState('')
  const [modo, setModo] = useState<Modo>('UNICA')
  const [quantidade, setQuantidade] = useState('2')
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    const locais: Record<string, string> = {}
    const centavos = centavosDe(valor)
    if (centavos === null) locais.valorCentavos = 'Informe um valor entre R$ 0,01 e R$ 9.999.999,99'
    const n = /^\d+$/.test(quantidade.trim()) ? Number(quantidade) : 0
    if (modo !== 'UNICA' && (n < 2 || n > 60)) locais.quantidade = 'Informe de 2 a 60 meses'
    if (modo === 'PARCELADA' && centavos !== null && n >= 2 && centavos < n) {
      locais.valorCentavos = 'O valor precisa dar ao menos 1 centavo por parcela'
    }
    if (!descricao.trim()) locais.descricao = 'Informe a descrição (até 200 caracteres)'
    if (!vencimento) locais.vencimento = 'Informe um vencimento válido'
    setCampos(locais)
    if (Object.keys(locais).length) return

    setEnviando(true)
    const corpo: Record<string, unknown> = { tipo, descricao, valorCentavos: centavos, vencimento }
    if (projetoId) corpo.projetoId = projetoId
    if (modo !== 'UNICA') corpo.repeticao = { modo, quantidade: n }
    const r = await chamar('/api/contas', 'POST', corpo)
    setEnviando(false)
    if (r.status === 201) aoCriar(r.corpo)
    else if (r.status === 400) setCampos(errosDeCampo(r))
    else if (r.status === 404) setCampos({ projetoId: 'Escolha um projeto válido' })
    else setErro(MSG_ERRO_GERAL)
  }

  return (
    <section className="bloco" aria-labelledby="c-nova">
      <h2 id="c-nova">Nova conta</h2>
      <form onSubmit={enviar} noValidate>
        <div className="linha-campos">
          <div className="campo">
            <label htmlFor="conta-tipo">Tipo</label>
            <select id="conta-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
              <option value="RECEBER">A receber</option>
              <option value="PAGAR">A pagar</option>
            </select>
            {campos.tipo && <p className="erro-campo">{campos.tipo}</p>}
          </div>
          <div className="campo">
            <label htmlFor="conta-repeticao">Repetição</label>
            <select id="conta-repeticao" value={modo} onChange={(e) => setModo(e.target.value as Modo)}>
              <option value="UNICA">Conta única</option>
              <option value="PARCELADA">Parcelado</option>
              <option value="MENSAL">Todo mês</option>
            </select>
            {campos.repeticao && <p className="erro-campo">{campos.repeticao}</p>}
          </div>
        </div>
        <Campo rotulo="Descrição" value={descricao} onChange={(e) => setDescricao(e.target.value)} erro={campos.descricao} />
        <div className="linha-campos">
          <Campo
            rotulo={modo === 'PARCELADA' ? 'Valor total (R$)' : 'Valor (R$)'}
            inputMode="decimal"
            placeholder="0,00"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            erro={campos.valorCentavos}
          />
          <Campo
            rotulo={modo === 'UNICA' ? 'Vencimento' : 'Primeiro vencimento'}
            type="date"
            value={vencimento}
            onChange={(e) => setVencimento(e.target.value)}
            erro={campos.vencimento}
          />
        </div>
        {modo !== 'UNICA' && (
          <Campo
            rotulo={modo === 'PARCELADA' ? 'Quantidade de parcelas' : 'Quantidade de meses'}
            inputMode="numeric"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            erro={campos.quantidade}
          />
        )}
        <div className="campo">
          <label htmlFor="conta-projeto">Projeto (opcional)</label>
          <select id="conta-projeto" value={projetoId} onChange={(e) => setProjetoId(e.target.value)}>
            <option value="">Sem projeto</option>
            {projetos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
          {campos.projetoId && <p className="erro-campo">{campos.projetoId}</p>}
        </div>
        {erro && (
          <p role="alert" className="erro-form">
            {erro}
          </p>
        )}
        <div className="acoes">
          <button type="submit" className="botao" disabled={enviando}>
            Criar conta
          </button>
          <button type="button" className="botao-claro" onClick={aoCancelar}>
            Cancelar
          </button>
        </div>
      </form>
    </section>
  )
}
