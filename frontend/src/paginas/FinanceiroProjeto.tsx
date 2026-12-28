import { useCallback, useEffect, useState } from 'react'
import { chamar } from '../api'
import { diaCurto, emAtraso, reais, tituloMes, type Conta } from './dinheiro'
import { hojeISO, type Projeto } from './etapas'

export default function FinanceiroProjeto({ projeto }: { projeto: Projeto }) {
  const [contas, setContas] = useState<Conta[] | null>(null)
  const [falhou, setFalhou] = useState(false)
  const hoje = hojeISO()
  const mes = hoje.slice(0, 7)
  const nomeMes = tituloMes(mes).split(' ')[0].toLowerCase()

  const carregar = useCallback(async () => {
    setFalhou(false)
    const r = await chamar('/api/contas')
    if (r.status === 200 && Array.isArray(r.corpo)) setContas(r.corpo)
    else setFalhou(true)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void carregar()
  }, [carregar])

  const doMes = (contas ?? [])
    .filter((c) => c.projeto?.id === projeto.id && c.vencimento.startsWith(mes))
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento))

  return (
    <section className="bloco secao-projeto" aria-labelledby="t-fin-projeto">
      <div className="secao-topo">
        <h2 id="t-fin-projeto">Parcelas de {nomeMes}</h2>
      </div>
      {contas === null && !falhou && <p role="status">Carregando...</p>}
      {falhou && (
        <div className="secao-falha">
          <p role="alert" className="erro-form">
            Não foi possível carregar
          </p>
          <button type="button" className="botao-claro" onClick={carregar}>
            Tentar de novo
          </button>
        </div>
      )}
      {contas !== null && doMes.length === 0 && <p className="secundario">Nenhuma parcela em {nomeMes}</p>}
      {doMes.length > 0 && (
        <ul className="linhas-projeto">
          {doMes.map((c) => {
            const receber = c.tipo === 'RECEBER'
            const atraso = emAtraso(c, hoje)
            const estado = c.baixada ? (receber ? 'Recebida' : 'Paga') : atraso ? 'Em atraso' : 'Em aberto'
            return (
              <li key={c.id} className="linha-conta-projeto">
                <span className="linha-conta-nome">
                  <strong>
                    {c.descricao}
                    {c.parcela && ` (${c.parcela.numero}/${c.parcela.total})`}
                  </strong>
                  <span className="secundario">
                    Vence {diaCurto(c.vencimento)} ·{' '}
                    <strong className={atraso ? 'vencido' : c.baixada ? 'conta-ok' : undefined}>{estado}</strong>
                  </span>
                </span>
                <strong>{reais(c.valorCentavos)}</strong>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
