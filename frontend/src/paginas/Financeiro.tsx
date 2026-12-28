import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { chamar, MSG_ERRO_GERAL } from '../api'
import { hojeISO } from './etapas'
import { dizer } from './Recado'
import JanelaNota from './JanelaNota'
import { MSG_CONTA_MUDOU, podeEmitirNota } from './dadosNota'
import {
  diaCurto,
  emAtraso,
  mesValido,
  reais,
  somarMeses,
  totaisDoMes,
  tituloMes,
  type Conta,
} from './dinheiro'

function Linha({
  c,
  hoje,
  aoAlternar,
  aoExcluir,
  aoNota,
}: {
  c: Conta
  hoje: string
  aoAlternar: (c: Conta) => void
  aoExcluir: (c: Conta) => void
  aoNota: (c: Conta) => void
}) {
  const receber = c.tipo === 'RECEBER'
  const atraso = emAtraso(c, hoje)
  const estado = c.baixada ? (receber ? 'Recebida' : 'Paga') : atraso ? 'Em atraso' : 'Em aberto'
  const detalhe = [
    c.projeto?.nome ?? (c.descricao === c.nome ? null : c.descricao),
    c.parcela ? `parcela ${c.parcela.numero} de ${c.parcela.total}` : null,
  ]
    .filter(Boolean)
    .join(', ')
  return (
    <li className="conta">
      <span className="conta-texto">
        <strong>{c.nome}</strong>
        {detalhe && <span className="secundario">{detalhe}</span>}
      </span>
      <span className="conta-venc">
        <span>Vence {diaCurto(c.vencimento)}</span>
        <span className={atraso ? 'vencido' : c.baixada ? 'conta-ok' : 'secundario'}>{estado}</span>
      </span>
      <strong className="conta-valor">{reais(c.valorCentavos)}</strong>
      <span className="conta-acoes">
        {c.baixada ? (
          !c.nota && (
            <button type="button" className="conta-desfazer" onClick={() => aoAlternar(c)} aria-label={`Desfazer a baixa de ${c.nome}`}>
              Desfazer
            </button>
          )
        ) : (
          <button type="button" className="botao-claro" onClick={() => aoAlternar(c)}>
            {receber ? 'Registrar recebimento' : 'Marcar como paga'}
          </button>
        )}
        {podeEmitirNota(c) && (
          <button type="button" className="botao-claro" onClick={() => aoNota(c)}>
            Emitir nota fiscal
          </button>
        )}
        {c.nota && (
          <button type="button" className="nota-emitida" onClick={() => aoNota(c)} aria-label={`Nota emitida de ${c.nome}`}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
            Nota emitida
          </button>
        )}
        {!c.nota && (
          <button type="button" className="botao-discreto" onClick={() => aoExcluir(c)} aria-label={`Excluir ${c.nome}`}>
            Excluir
          </button>
        )}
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
  const [notaDe, setNotaDe] = useState<string | null>(null)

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

  async function aposFalha(status: number) {
    if (status === 409) {
      await carregar()
      setAviso(MSG_CONTA_MUDOU)
    } else if (status === 404) {
      await carregar()
      setAviso('Conta não encontrada')
    } else setAviso(MSG_ERRO_GERAL)
  }

  async function alternar(c: Conta) {
    setAviso('')
    const r = await chamar(`/api/contas/${c.id}`, 'PATCH', { baixada: !c.baixada })
    if (r.status === 200) {
      setContas((cs) => cs.map((x) => (x.id === c.id ? r.corpo : x)))
      dizer(c.baixada ? 'Baixa desfeita' : c.tipo === 'RECEBER' ? 'Recebimento registrado' : 'Conta marcada como paga')
    } else await aposFalha(r.status)
  }

  async function excluir(c: Conta) {
    if (!window.confirm(`Excluir a conta "${c.nome}"?`)) return
    setAviso('')
    const r = await chamar(`/api/contas/${c.id}`, 'DELETE')
    if (r.status === 204) setContas((cs) => cs.filter((x) => x.id !== c.id))
    else await aposFalha(r.status)
  }

  async function notaMudou() {
    setNotaDe(null)
    await carregar()
    setAviso(MSG_CONTA_MUDOU)
  }

  async function notaAtualizada() {
    setNotaDe(null)
    await carregar()
  }

  const pronto = !carregando && !falhou
  const contaDaNota = contas.find((c) => c.id === notaDe)
  const t = totaisDoMes(contas, mes)
  const tipo = aba === 'pagar' ? 'PAGAR' : 'RECEBER'
  const doMes = contas.filter((c) => c.tipo === tipo && c.vencimento.startsWith(mes))

  return (
    <>
      {carregando && <p role="status">Carregando...</p>}
      {falhou && <p role="alert">{MSG_ERRO_GERAL}</p>}
      {aviso && (
        <p role="alert" className="erro-form">
          {aviso}
        </p>
      )}

      {pronto && (
        <>
          <div className="mes-cabecalho">
            <button type="button" className="botao-discreto seta" aria-label="Mês anterior" onClick={() => irParaMes(somarMeses(mes, -1))}>
              ‹
            </button>
            <h1 className="mes-titulo">{tituloMes(mes)}</h1>
            <button type="button" className="botao-discreto seta" aria-label="Próximo mês" onClick={() => irParaMes(somarMeses(mes, 1))}>
              ›
            </button>
            {mes !== hoje.slice(0, 7) && (
              <button type="button" className="botao-discreto" onClick={() => irParaMes(hoje.slice(0, 7))}>
                Hoje
              </button>
            )}
          </div>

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
                <Linha key={c.id} c={c} hoje={hoje} aoAlternar={alternar} aoExcluir={excluir} aoNota={(x) => setNotaDe(x.id)} />
              ))}
            </ul>
          )}
        </>
      )}

      {contaDaNota && (
        <JanelaNota conta={contaDaNota} aoMudou={notaMudou} aoAtualizar={notaAtualizada} aoFechar={() => setNotaDe(null)} />
      )}
    </>
  )
}
