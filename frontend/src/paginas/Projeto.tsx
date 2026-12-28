import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { chamar, MSG_ERRO_GERAL } from '../api'
import AbaAgentes from './AbaAgentes'
import AbaArquivos from './AbaArquivos'
import { area, dataBR, ETAPAS, proximaEtapa, ROTULO_ETAPA, vencido, type Projeto as ProjetoDados } from './etapas'

export default function Projeto() {
  const { id } = useParams()
  const [busca, setBusca] = useSearchParams()
  const pedida = busca.get('aba')
  const aba = pedida === 'arquivos' || pedida === 'agentes' ? pedida : 'resumo'
  const [projeto, setProjeto] = useState<ProjetoDados | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [naoEncontrado, setNaoEncontrado] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const [aviso, setAviso] = useState('')
  const [erro, setErro] = useState('')
  const [avancando, setAvancando] = useState(false)

  const carregar = useCallback(async () => {
    const r = await chamar(`/api/projetos/${encodeURIComponent(id ?? '')}`)
    if (r.status === 200) {
      setProjeto(r.corpo)
      setFalhou(false)
    } else if (r.status === 404) setNaoEncontrado(true)
    else setFalhou(true)
    setCarregando(false)
  }, [id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar()
  }, [carregar])

  async function avancar() {
    if (!projeto) return
    setAviso('')
    setErro('')
    setAvancando(true)
    const r = await chamar(`/api/projetos/${projeto.id}/avancar`, 'POST', { etapaAtual: projeto.etapa })
    setAvancando(false)
    if (r.status === 200) setProjeto(r.corpo)
    else if (r.status === 409) {
      await carregar()
      setAviso('A etapa mudou. Veja a atual e tente de novo')
    } else if (r.status === 404) setNaoEncontrado(true)
    else setErro(MSG_ERRO_GERAL)
  }

  if (carregando) return <p role="status">Carregando...</p>
  if (naoEncontrado)
    return (
      <>
        <h1>Projeto não encontrado</h1>
        <p>
          <Link to="/projetos">Voltar para Projetos</Link>
        </p>
      </>
    )
  if (falhou || !projeto) return <p role="alert">{MSG_ERRO_GERAL}</p>

  const proxima = proximaEtapa(projeto.etapa)
  const c = projeto.cliente
  return (
    <>
      <p>
        <Link to="/projetos">Projetos</Link>
      </p>
      <h1>{projeto.nome}</h1>

      <div className="abas" role="tablist" aria-label="Seções do projeto">
        {(
          [
            ['resumo', 'Resumo'],
            ['arquivos', 'Arquivos'],
            ['agentes', 'Agentes'],
          ] as const
        ).map(([chave, rotulo]) => (
          <button
            key={chave}
            type="button"
            role="tab"
            id={`aba-${chave}`}
            aria-selected={aba === chave}
            aria-controls="painel-projeto"
            className={aba === chave ? 'aba aba-ativa' : 'aba'}
            onClick={() => setBusca(chave === 'resumo' ? {} : { aba: chave }, { replace: true })}
          >
            {rotulo}
          </button>
        ))}
      </div>

      <div id="painel-projeto" role="tabpanel" aria-labelledby={`aba-${aba}`}>
        {aba === 'arquivos' && <AbaArquivos projetoId={projeto.id} />}
        {aba === 'agentes' && <AbaAgentes projetoId={projeto.id} />}
        {aba === 'resumo' && (
          <>
            <section className="bloco" aria-labelledby="t-resumo">
              <h2 id="t-resumo">Resumo</h2>
              <ol className="etapas" aria-label="Etapas">
                {ETAPAS.map((e) => (
                  <li
                    key={e}
                    className={e === projeto.etapa ? 'etapa-atual' : undefined}
                    aria-current={e === projeto.etapa ? 'step' : undefined}
                  >
                    {ROTULO_ETAPA[e]}
                  </li>
                ))}
              </ol>
              <dl className="dados">
                <dt>Etapa atual</dt>
                <dd>{ROTULO_ETAPA[projeto.etapa]}</dd>
                <dt>Prazo</dt>
                <dd className={vencido(projeto) ? 'vencido' : undefined}>
                  {dataBR(projeto.prazo)}
                  {vencido(projeto) && ' (vencido)'}
                </dd>
                <dt>Área</dt>
                <dd>{area(projeto.areaM2)}</dd>
              </dl>
              {aviso && (
                <p role="alert" className="erro-form">
                  {aviso}
                </p>
              )}
              {erro && (
                <p role="alert" className="erro-form">
                  {erro}
                </p>
              )}
              {proxima && (
                <button type="button" className="botao" onClick={avancar} disabled={avancando}>
                  Avançar para {ROTULO_ETAPA[proxima]}
                </button>
              )}
            </section>

            <section className="bloco" aria-labelledby="t-cliente">
              <h2 id="t-cliente">Cliente</h2>
              <dl className="dados">
                <dt>Nome</dt>
                <dd>{c.nome}</dd>
                <dt>E-mail</dt>
                <dd>{c.email ?? '—'}</dd>
                <dt>Telefone</dt>
                <dd>{c.telefone ?? '—'}</dd>
              </dl>
            </section>
          </>
        )}
      </div>
    </>
  )
}
