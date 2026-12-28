import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { chamar, MSG_ERRO_GERAL } from '../api'
import { hojeISO } from './etapas'
import NovaConta from './NovaConta'
import {
  diaCurto,
  emAtraso,
  mesValido,
  reais,
  resumo,
  somarMeses,
  totaisDoMes,
  tituloMes,
  type Conta,
} from './dinheiro'

function plural(n: number, um: string, varios: string) {
  return `${n} ${n === 1 ? um : varios}`
}

function Linha({ c, hoje, aoAlternar, aoExcluir }: { c: Conta; hoje: string; aoAlternar: (c: Conta) => void; aoExcluir: (c: Conta) => void }) {
  const receber = c.tipo === 'RECEBER'
  const atraso = emAtraso(c, hoje)
  const estado = c.baixada ? (receber ? 'Recebida' : 'Paga') : atraso ? 'Em atraso' : 'Em aberto'
  const detalhe = [
    c.projeto?.nome,
    c.projeto ? c.descricao : null,
    c.parcela ? `parcela ${c.parcela.numero} de ${c.parcela.total}` : null,
  ]
    .filter(Boolean)
    .join(', ')
  return (
    <li className="conta">
      <span className="conta-texto">
        <strong>{c.projeto?.cliente ?? c.descricao}</strong>
        {detalhe && <span className="secundario">{detalhe}</span>}
      </span>
      <span className="conta-venc">
        <span>Vence {diaCurto(c.vencimento)}</span>
        <span className={atraso ? 'vencido' : c.baixada ? 'conta-ok' : 'secundario'}>{estado}</span>
      </span>
      <strong className="conta-valor">{reais(c.valorCentavos)}</strong>
      <span className="conta-acoes">
        <button type="button" className="botao-claro" onClick={() => aoAlternar(c)}>
          {c.baixada ? 'Desfazer baixa' : receber ? 'Registrar recebimento' : 'Registrar pagamento'}
        </button>
        <button type="button" className="botao-claro botao-excluir" onClick={() => aoExcluir(c)} aria-label={`Excluir ${c.descricao}`}>
          Excluir
        </button>
      </span>
    </li>
  )
}

export default function Financeiro() {
  const [params, setParams] = useSearchParams()
  const hoje = hojeISO()
  const mesParam = params.get('mes')
  const mes = mesValido(mesParam) ? mesParam : hoje.slice(0, 7)
  const aba = params.get('aba') === 'pagar' ? 'pagar' : 'receber'

  const [contas, setContas] = useState<Conta[]>([])
  const [carregando, setCarregando] = useState(true)
  const [falhou, setFalhou] = useState(false)
  const [aviso, setAviso] = useState('')
  const [formAberto, setFormAberto] = useState(false)
  const [projetos, setProjetos] = useState<{ id: string; nome: string }[]>([])

  const carregar = useCallback(async () => {
    const r = await chamar('/api/contas')
    if (r.status === 200) {
      setContas(r.corpo)
      setFalhou(false)
    } else setFalhou(true)
    setCarregando(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar()
  }, [carregar])

  function ir(mudar: (p: URLSearchParams) => void) {
    const p = new URLSearchParams(params)
    mudar(p)
    setParams(p, { replace: true })
  }

  function irParaMes(m: string) {
    ir((p) => {
      if (m === hoje.slice(0, 7)) p.delete('mes')
      else p.set('mes', m)
    })
  }

  async function abrirForm() {
    setFormAberto(true)
    const r = await chamar('/api/projetos')
    if (r.status === 200) setProjetos(r.corpo)
  }

  function aposCriar(criadas: Conta[]) {
    setContas((cs) => [...cs, ...criadas].sort((a, b) => a.vencimento.localeCompare(b.vencimento)))
    setFormAberto(false)
    ir((p) => {
      const m = criadas[0].vencimento.slice(0, 7)
      if (m === hoje.slice(0, 7)) p.delete('mes')
      else p.set('mes', m)
      p.set('aba', criadas[0].tipo === 'PAGAR' ? 'pagar' : 'receber')
    })
  }

  async function aposFalha(status: number) {
    if (status === 404) {
      await carregar()
      setAviso('Conta não encontrada')
    } else setAviso(MSG_ERRO_GERAL)
  }

  async function alternar(c: Conta) {
    setAviso('')
    const r = await chamar(`/api/contas/${c.id}`, 'PATCH', { baixada: !c.baixada })
    if (r.status === 200) setContas((cs) => cs.map((x) => (x.id === c.id ? r.corpo : x)))
    else await aposFalha(r.status)
  }

  async function excluir(c: Conta) {
    if (!window.confirm(`Excluir a conta "${c.descricao}"?`)) return
    setAviso('')
    const r = await chamar(`/api/contas/${c.id}`, 'DELETE')
    if (r.status === 204) setContas((cs) => cs.filter((x) => x.id !== c.id))
    else await aposFalha(r.status)
  }

  const pronto = !carregando && !falhou
  const t = totaisDoMes(contas, mes)
  const r = resumo(contas, hoje)
  const tipo = aba === 'pagar' ? 'PAGAR' : 'RECEBER'
  const doMes = contas.filter((c) => c.tipo === tipo && c.vencimento.startsWith(mes))
  const temResumo = r.vencidasReceber[0] + r.vencidasPagar[0] + r.proximas > 0

  return (
    <>
      <div className="titulo-linha">
        <h1>Financeiro</h1>
        {pronto && !formAberto && (
          <button type="button" className="botao" onClick={abrirForm}>
            Novo
          </button>
        )}
      </div>

      {carregando && <p role="status">Carregando...</p>}
      {falhou && <p role="alert">{MSG_ERRO_GERAL}</p>}
      {aviso && (
        <p role="alert" className="erro-form">
          {aviso}
        </p>
      )}

      {pronto && (
        <>
          {formAberto && <NovaConta projetos={projetos} aoCancelar={() => setFormAberto(false)} aoCriar={aposCriar} />}
          <div className="navegar-semana">
            <button type="button" className="botao-claro" onClick={() => irParaMes(somarMeses(mes, -1))}>
              Mês anterior
            </button>
            <button type="button" className="botao-claro" onClick={() => irParaMes(hoje.slice(0, 7))}>
              Hoje
            </button>
            <button type="button" className="botao-claro" onClick={() => irParaMes(somarMeses(mes, 1))}>
              Próximo mês
            </button>
          </div>
          <h2 className="mes-titulo">{tituloMes(mes)}</h2>

          <dl className="totais">
            <div>
              <dt>Recebido</dt>
              <dd>{reais(t.recebido)}</dd>
            </div>
            <div>
              <dt>A receber</dt>
              <dd>{reais(t.aReceber)}</dd>
            </div>
            <div>
              <dt>Pago</dt>
              <dd>{reais(t.pago)}</dd>
            </div>
            <div>
              <dt>A pagar</dt>
              <dd>{reais(t.aPagar)}</dd>
            </div>
            <div>
              <dt>Saldo previsto</dt>
              <dd>{reais(t.saldo)}</dd>
            </div>
          </dl>

          {temResumo && (
            <section className="bloco resumo-contas" aria-label="Vencidas e próximos vencimentos">
              {r.vencidasReceber[0] > 0 && (
                <p className="vencido">
                  {plural(r.vencidasReceber[0], 'conta a receber vencida', 'contas a receber vencidas')}: {reais(r.vencidasReceber[1])}
                </p>
              )}
              {r.vencidasPagar[0] > 0 && (
                <p className="vencido">
                  {plural(r.vencidasPagar[0], 'conta a pagar vencida', 'contas a pagar vencidas')}: {reais(r.vencidasPagar[1])}
                </p>
              )}
              {r.proximas > 0 && <p>{plural(r.proximas, 'conta vence', 'contas vencem')} nos próximos 7 dias</p>}
            </section>
          )}

          <div className="alternador aba-contas" role="group" aria-label="Tipo de conta">
            <button type="button" aria-pressed={aba === 'receber'} onClick={() => ir((p) => p.set('aba', 'receber'))}>
              A receber
            </button>
            <button type="button" aria-pressed={aba === 'pagar'} onClick={() => ir((p) => p.set('aba', 'pagar'))}>
              A pagar
            </button>
          </div>

          {doMes.length === 0 ? (
            <p className="secundario">Nenhuma conta neste mês</p>
          ) : (
            <ul className="bloco lista-contas">
              {doMes.map((c) => (
                <Linha key={c.id} c={c} hoje={hoje} aoAlternar={alternar} aoExcluir={excluir} />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  )
}
