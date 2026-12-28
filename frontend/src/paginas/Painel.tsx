import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { chamar } from '../api'
import { useSessao } from '../sessao'
import { useEstudio } from './dadosEstudio'
import { reais, type Conta } from './dinheiro'
import { ETAPAS, hojeISO, marcoTexto, ROTULO_ETAPA, situacaoEtapa, vencido, type Projeto } from './etapas'
import { cortar, indicadores, LIMITE_ITENS, projetosEmAndamento, tituloDoDia } from './dadosPainel'
import LinhaPendencia from './LinhaPendencia'
import type { Cotacao } from './pedidos'
import type { Compromisso, Orcamento, Prazo } from './semana'
import { useListaPrecisaDeVoce } from './pendencias'

type Agenda = { compromissos: Compromisso[]; prazos: Prazo[]; orcamentos?: Orcamento[] }
type Dados = {
  agenda: Agenda
  projetos: Projeto[]
  cotacoes: Cotacao[]
  contas: Conta[]
}
type Nome = keyof Dados
type Fonte<T> = { estado: 'carregando' | 'ok' | 'erro'; dados?: T }
type Fontes = { [N in Nome]?: Fonte<Dados[N]> }

// Dados usáveis: mantém os anteriores durante a recarga, descarta os de uma carga que falhou.
function usar<T>(f: Fonte<T> | undefined): T | undefined {
  return f && f.estado !== 'erro' ? f.dados : undefined
}

const DO_TITULAR: Nome[] = ['cotacoes', 'contas']
const DE_TODOS: Nome[] = ['agenda', 'projetos']

function endereco(n: Nome, hoje: string): string {
  return n === 'agenda' ? `/api/agenda?de=${hoje}&ate=${hoje}` : `/api/${n}`
}

function useFontes(titular: boolean) {
  const [fontes, setFontes] = useState<Fontes>({})
  const sequencia = useRef<Partial<Record<Nome, number>>>({})
  const nomes = titular ? [...DE_TODOS, ...DO_TITULAR] : DE_TODOS

  const carregar = useCallback(async (quais: Nome[]) => {
    const hoje = hojeISO()
    setFontes((f) => {
      const novo = { ...f } as Record<string, unknown>
      for (const n of quais) novo[n] = { estado: 'carregando', dados: f[n]?.dados }
      return novo as Fontes
    })
    await Promise.allSettled(
      quais.map(async (n) => {
        const minha = (sequencia.current[n] = (sequencia.current[n] ?? 0) + 1)
        const r = await chamar(endereco(n, hoje))
        if (minha !== sequencia.current[n]) return // resposta de carga antiga
        const ok = r.status === 200 && r.corpo !== null
        setFontes((f) => ({ ...f, [n]: ok ? { estado: 'ok', dados: r.corpo } : { estado: 'erro', dados: f[n]?.dados } }))
      }),
    )
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void carregar(nomes)
    const voltou = () => {
      if (!document.hidden) void carregar(nomes)
    }
    document.addEventListener('visibilitychange', voltou)
    return () => document.removeEventListener('visibilitychange', voltou)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carregar, titular])

  return { fontes, carregar }
}

function Falha({ aoTentar, texto = 'Não foi possível carregar' }: { aoTentar: () => void; texto?: string }) {
  return (
    <div role="alert" className="painel-falha">
      <span>{texto}</span>
      <button type="button" className="botao-claro" onClick={aoTentar}>
        Tentar de novo
      </button>
    </div>
  )
}

function PrecisaDeVoce() {
  const [tudo, setTudo] = useState(false)
  const { dados: estudio } = useEstudio()
  const { itens, carregando, falhas, recarregar } = useListaPrecisaDeVoce(estudio?.trabalhos)
  const todas = falhas.length > 0 && itens.length === 0
  const visiveis = cortar(itens, tudo)
  const resto = itens.length - LIMITE_ITENS

  return (
    <section className="bloco painel-bloco" aria-labelledby="t-precisa">
      <h2 id="t-precisa">Precisa de você</h2>
      {carregando && <p role="status">Carregando...</p>}
      {!carregando && todas && <Falha aoTentar={() => void recarregar(falhas)} />}
      {!carregando && !todas && falhas.length > 0 && (
        <Falha aoTentar={() => void recarregar(falhas)} texto="Lista incompleta: parte não foi carregada" />
      )}
      {!carregando && itens.length === 0 && falhas.length === 0 && (
        <p className="secundario">Nada esperando decisão. Bom momento para olhar os projetos.</p>
      )}
      {itens.length > 0 && (
        <ul className="lista painel-lista">
          {visiveis.map((i) => (
            <LinhaPendencia key={i.chave} item={i} />
          ))}
        </ul>
      )}
      {!tudo && resto > 0 && (
        <button type="button" className="botao-claro" onClick={() => setTudo(true)}>
          Ver mais {resto}
        </button>
      )}
    </section>
  )
}

function Hoje({ fonte, aoTentar }: { fonte: Fonte<Agenda> | undefined; aoTentar: () => void }) {
  const a = fonte?.dados
  const compromissos = [...(a?.compromissos ?? [])].sort((x, y) => x.inicio.localeCompare(y.inicio) || x.titulo.localeCompare(y.titulo))
  const prazos = [...(a?.prazos ?? [])].sort((x, y) => x.projetoNome.localeCompare(y.projetoNome))
  const orcamentos = [...(a?.orcamentos ?? [])].sort((x, y) => x.solicitante.localeCompare(y.solicitante))
  const vazio = compromissos.length + prazos.length + orcamentos.length === 0
  return (
    <section className="bloco painel-bloco" aria-labelledby="t-hoje">
      <h2 id="t-hoje">Hoje</h2>
      {(!fonte || fonte.estado === 'carregando') && !fonte?.dados && <p role="status">Carregando...</p>}
      {fonte?.estado === 'erro' && <Falha aoTentar={aoTentar} />}
      {a && fonte?.estado !== 'erro' && vazio && <p className="secundario">Nada na agenda de hoje</p>}
      {a && fonte?.estado !== 'erro' && !vazio && (
        <ul className="lista painel-lista">
          {compromissos.map((c) => (
            <li key={`c-${c.id}`} className="painel-item">
              <Link to={`/agenda/compromissos/${c.id}`} className="painel-hoje">
                <span className="painel-hora">{c.inicio}</span>
                <span className="painel-texto">
                  <strong>{c.titulo}</strong>
                  {(c.local || c.projeto) && <span className="secundario">{c.local || c.projeto?.nome}</span>}
                </span>
              </Link>
            </li>
          ))}
          {prazos.map((p) => (
            <li key={`p-${p.projetoId}`} className="painel-item">
              <Link to={`/projetos/${p.projetoId}`} className="painel-hoje">
                <span className="painel-hora">Prazo</span>
                <span className="painel-texto">
                  <strong>{p.projetoNome}</strong>
                  <span className="secundario">Prazo do projeto</span>
                </span>
              </Link>
            </li>
          ))}
          {orcamentos.map((o) => (
            <li key={`o-${o.cotacaoId}`} className="painel-item">
              <Link to={`/cotacoes/${o.cotacaoId}`} className="painel-hoje">
                <span className="painel-hora">Orçam.</span>
                <span className="painel-texto">
                  <strong>Orçamento de {o.solicitante}</strong>
                  <span className="secundario">Prazo hoje</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link to="/agenda" className="painel-ver">
        Ver a semana
      </Link>
    </section>
  )
}

function Cartao({
  rotulo,
  valor,
  sub,
  para,
  fontes,
  aoTentar,
}: {
  rotulo: string
  valor: string | undefined
  sub: string
  para: string
  fontes: (Fonte<unknown> | undefined)[]
  aoTentar: () => void
}) {
  const erro = fontes.some((f) => f?.estado === 'erro')
  const carregando = !erro && fontes.some((f) => !f || f.estado === 'carregando') && valor === undefined
  return (
    <div className="indicador">
      <span className="secundario">{rotulo}</span>
      {erro ? (
        <Falha aoTentar={aoTentar} />
      ) : carregando || valor === undefined ? (
        <p role="status" className="secundario">
          Carregando...
        </p>
      ) : (
        <Link to={para} className="indicador-link" aria-label={`${rotulo}: ${valor}`}>
          <strong className="indicador-valor">{valor}</strong>
          <span className="secundario">{sub}</span>
        </Link>
      )}
    </div>
  )
}

function LinhaProjeto({ p }: { p: Projeto }) {
  return (
    <li className="projeto-linha">
      <Link to={`/projetos/${p.id}`} className="projeto-linha-link">
        <span className="projeto-linha-nome">
          <strong>{p.nome}</strong>
        </span>
        <span className="projeto-linha-etapa">
          <span>{ROTULO_ETAPA[p.etapa]}</span>
          <ol className="faixa-mini" aria-label={ROTULO_ETAPA[p.etapa]}>
            {ETAPAS.map((e) => {
              const s = situacaoEtapa(e, p.etapa)
              return <li key={e} className={s === 'Concluída' ? 'faixa-feita' : s === 'Em andamento' ? 'faixa-atual' : undefined} />
            })}
          </ol>
        </span>
        <span className={vencido(p) ? 'projeto-linha-marco vencido' : 'projeto-linha-marco'}>
          {marcoTexto(p)}
          {vencido(p) && ' · atrasado'}
        </span>
      </Link>
    </li>
  )
}

export default function Painel() {
  const { estado } = useSessao()
  const titular = estado.fase === 'logado' && estado.usuario.papel === 'TITULAR'
  const { fontes, carregar } = useFontes(titular)
  const hoje = hojeISO()
  const ind = indicadores(
    {
      projetos: usar(fontes.projetos),
      cotacoes: usar(fontes.cotacoes),
      contas: usar(fontes.contas),
    },
    hoje,
  )
  const projetos = projetosEmAndamento(usar(fontes.projetos) ?? [])

  return (
    <>
      <h1>{tituloDoDia(hoje)}</h1>
      <div className="painel-topo">
        <PrecisaDeVoce />
        <Hoje fonte={fontes.agenda} aoTentar={() => void carregar(['agenda'])} />
      </div>

      <section className="painel-indicadores" aria-label="Indicadores">
        <Cartao
          rotulo="Projetos ativos"
          valor={ind.projetos && String(ind.projetos.total)}
          sub={ind.projetos ? `${ind.projetos.emObra} em obra` : ''}
          para="/projetos"
          fontes={[fontes.projetos]}
          aoTentar={() => void carregar(['projetos'])}
        />
        {titular && (
          <>
            <Cartao
              rotulo="Orçamentos a enviar"
              valor={ind.orcamentos && String(ind.orcamentos.aEnviar)}
              sub={ind.orcamentos ? `${ind.orcamentos.novos} ${ind.orcamentos.novos === 1 ? 'pedido novo' : 'pedidos novos'}` : ''}
              para="/cotacoes"
              fontes={[fontes.cotacoes]}
              aoTentar={() => void carregar(['cotacoes'])}
            />
            <Cartao
              rotulo={`A receber em ${ind.mesAtual ?? ''}`}
              valor={ind.receber && reais(ind.receber.noMes)}
              sub={ind.receber ? (ind.receber.emAtraso > 0 ? `${reais(ind.receber.emAtraso)} em atraso` : 'Nada em atraso') : ''}
              para={`/financeiro?mes=${hoje.slice(0, 7)}&aba=receber`}
              fontes={[fontes.contas]}
              aoTentar={() => void carregar(['contas'])}
            />
            <Cartao
              rotulo="Saldo previsto do mês"
              valor={ind.saldo === undefined ? undefined : reais(ind.saldo)}
              sub={ind.saldoAtraso ? `Contando os ${reais(ind.saldoAtraso)} em atraso` : 'Se tudo for pago em dia'}
              para={`/financeiro?mes=${hoje.slice(0, 7)}`}
              fontes={[fontes.contas]}
              aoTentar={() => void carregar(['contas'])}
            />
          </>
        )}
      </section>

      <section aria-labelledby="t-projetos">
        <div className="titulo-linha">
          <h2 id="t-projetos">Projetos em andamento</h2>
          <Link to="/projetos" className="painel-todos">
            Ver todos
          </Link>
        </div>
        {(!fontes.projetos || fontes.projetos.estado === 'carregando') && !fontes.projetos?.dados && (
          <p role="status">Carregando...</p>
        )}
        {fontes.projetos?.estado === 'erro' && <Falha aoTentar={() => void carregar(['projetos'])} />}
        {usar(fontes.projetos) && projetos.length === 0 && (
          <p className="secundario">Nenhum projeto em andamento</p>
        )}
        {projetos.length > 0 && (
          <ul className="projetos-linhas">
            {projetos.map((p) => (
              <LinhaProjeto key={p.id} p={p} />
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
