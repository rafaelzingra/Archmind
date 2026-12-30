import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { useSessao } from '../sessao'
import { chamar, errosDeCampo, MSG_ERRO_GERAL } from '../api'
import AbaAgentes from './AbaAgentes'
import AbaArquivos from './AbaArquivos'
import Campo from './Campo'
import { numeroBR } from '../numero'
import {
  area,
  dataBR,
  etapaAnterior,
  marcoTexto,
  ETAPAS,
  proximaEtapa,
  ROTULO_ETAPA,
  situacaoEtapa,
  TIPOS_SUGERIDOS,
  vencido,
  type Projeto as ProjetoDados,
} from './etapas'
import FinanceiroProjeto from './FinanceiroProjeto'
import Janela from './Janela'
import Planta from './Planta'
import VisaoGeralProjeto from './VisaoGeralProjeto'

type Acao = 'voltar' | 'arquivar' | 'restaurar'

function Confirmar({
  titulo,
  texto,
  rotulo,
  erro,
  enviando,
  aoConfirmar,
  aoFechar,
}: {
  titulo: string
  texto: string
  rotulo: string
  erro: string
  enviando: boolean
  aoConfirmar: () => void
  aoFechar: () => void
}) {
  return (
    <Janela titulo={titulo} aoFechar={aoFechar}>
      <p>{texto}</p>
      {erro && (
        <p role="alert" className="erro-form">
          {erro}
        </p>
      )}
      <div className="acoes">
        <button type="button" className="botao" onClick={aoConfirmar} disabled={enviando}>
          {rotulo}
        </button>
        <button type="button" className="botao-claro" onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </Janela>
  )
}

function EditarDados({
  projeto,
  aoFechar,
  aoSalvar,
}: {
  projeto: ProjetoDados
  aoFechar: () => void
  aoSalvar: (p: ProjetoDados) => void
}) {
  const [nome, setNome] = useState(projeto.nome)
  const [cNome, setCNome] = useState(projeto.cliente.nome)
  const [cEmail, setCEmail] = useState(projeto.cliente.email ?? '')
  const [cTelefone, setCTelefone] = useState(projeto.cliente.telefone ?? '')
  const [tipo, setTipo] = useState(projeto.tipo ?? '')
  const [local, setLocal] = useState(projeto.local ?? '')
  const [marco, setMarco] = useState(projeto.marcoRotulo)
  const [prazo, setPrazo] = useState(projeto.prazo ?? '')
  const [areaTxt, setAreaTxt] = useState(projeto.areaM2 === null ? '' : String(projeto.areaM2).replace('.', ','))
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setCampos({})
    setErro('')
    const areaNum = areaTxt.trim() === '' ? null : numeroBR(areaTxt)
    if (areaTxt.trim() !== '' && areaNum === null) {
      setCampos({ areaM2: 'Informe uma área maior que zero, com até 2 casas decimais' })
      return
    }
    setEnviando(true)
    const c = projeto.cliente
    if (cNome !== c.nome || cEmail !== (c.email ?? '') || cTelefone !== (c.telefone ?? '')) {
      const rc = await chamar(`/api/clientes/${encodeURIComponent(c.id)}`, 'PUT', {
        nome: cNome,
        email: cEmail,
        telefone: cTelefone,
      })
      if (rc.status !== 200) {
        setEnviando(false)
        if (rc.status === 400) {
          const e = errosDeCampo(rc)
          setCampos({ clienteNome: e.nome, clienteEmail: e.email, clienteTelefone: e.telefone })
        } else if (rc.status === 409) setErro('Este cliente está arquivado. Traga o cliente de volta antes de editar')
        else setErro(MSG_ERRO_GERAL)
        return
      }
    }
    const r = await chamar(`/api/projetos/${encodeURIComponent(projeto.id)}`, 'PUT', {
      nome,
      tipo,
      local,
      marcoRotulo: marco,
      prazo: prazo || null,
      areaM2: areaNum,
    })
    setEnviando(false)
    if (r.status === 200) aoSalvar(r.corpo)
    else if (r.status === 400) setCampos(errosDeCampo(r))
    else if (r.status === 409) setErro('Este projeto está arquivado. Traga o projeto de volta antes de editar')
    else setErro(MSG_ERRO_GERAL)
  }

  return (
    <Janela titulo="Editar dados" aoFechar={aoFechar}>
      <form onSubmit={enviar} noValidate>
        <Campo rotulo="Nome do projeto" value={nome} onChange={(e) => setNome(e.target.value)} erro={campos.nome} />
        <Campo
          rotulo="Nome do cliente"
          value={cNome}
          onChange={(e) => setCNome(e.target.value)}
          erro={campos.clienteNome}
        />
        <Campo
          rotulo="E-mail do cliente"
          type="email"
          value={cEmail}
          onChange={(e) => setCEmail(e.target.value)}
          erro={campos.clienteEmail}
        />
        <Campo
          rotulo="Telefone do cliente"
          type="tel"
          value={cTelefone}
          onChange={(e) => setCTelefone(e.target.value)}
          erro={campos.clienteTelefone}
        />
        <Campo rotulo="Tipo" list="tipos-editar" value={tipo} onChange={(e) => setTipo(e.target.value)} erro={campos.tipo} />
        <datalist id="tipos-editar">
          {TIPOS_SUGERIDOS.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        <Campo rotulo="Local" value={local} onChange={(e) => setLocal(e.target.value)} erro={campos.local} />
        <Campo
          rotulo="Rótulo do marco"
          placeholder="Entrega"
          value={marco}
          onChange={(e) => setMarco(e.target.value)}
          erro={campos.marcoRotulo}
        />
        <Campo rotulo="Prazo" type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} erro={campos.prazo} />
        <Campo
          rotulo="Área (m²)"
          inputMode="decimal"
          value={areaTxt}
          onChange={(e) => setAreaTxt(e.target.value)}
          erro={campos.areaM2}
        />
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

export default function Projeto() {
  const { id } = useParams()
  const [busca, setBusca] = useSearchParams()
  const { estado } = useSessao()
  const titular = estado.fase === 'logado' && estado.usuario.papel === 'TITULAR'
  const pedida = busca.get('aba')
  const aba =
    pedida === 'arquivos' || pedida === 'agentes' || (pedida === 'financeiro' && titular) ? pedida : 'resumo'
  const [projeto, setProjeto] = useState<ProjetoDados | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [naoEncontrado, setNaoEncontrado] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const [aviso, setAviso] = useState('')
  const [erro, setErro] = useState('')
  const [avancando, setAvancando] = useState(false)
  const [editando, setEditando] = useState(false)
  const [acao, setAcao] = useState<Acao | null>(null)
  const [erroAcao, setErroAcao] = useState('')
  const [executando, setExecutando] = useState(false)
  const navegar = useNavigate()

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

  function abrirAcao(a: Acao) {
    setErroAcao('')
    setAcao(a)
  }

  async function confirmarAcao() {
    if (!projeto || !acao) return
    setErroAcao('')
    setExecutando(true)
    const corpo = acao === 'voltar' ? { etapaAtual: projeto.etapa } : {}
    const r = await chamar(`/api/projetos/${encodeURIComponent(projeto.id)}/${acao}`, 'POST', corpo)
    setExecutando(false)
    const motivo = r.corpo?.erro
    if (r.status === 200) {
      setAcao(null)
      if (acao === 'arquivar') navegar('/projetos')
      else setProjeto(r.corpo)
    } else if (r.status === 404) {
      setAcao(null)
      setNaoEncontrado(true)
    } else if (r.status === 409 && motivo === 'agente_trabalhando') {
      setErroAcao('Este projeto tem um agente trabalhando. Espere ele terminar ou recuse o trabalho')
    } else if (r.status === 409) {
      setAcao(null)
      await carregar()
      setAviso(motivo === 'projeto_arquivado' ? 'Este projeto está arquivado' : 'A etapa mudou. Veja a atual e tente de novo')
    } else setErroAcao(MSG_ERRO_GERAL)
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
  const anterior = etapaAnterior(projeto.etapa)
  const arquivado = Boolean(projeto.arquivadoEm)
  const c = projeto.cliente
  return (
    <>
      <div className="projeto-topo">
        <Link className="voltar" to="/projetos">
          Voltar aos projetos
        </Link>
        <span className="projeto-acoes">
          {arquivado ? (
            <button type="button" className="botao-texto" onClick={() => abrirAcao('restaurar')}>
              Trazer de volta
            </button>
          ) : (
            <>
              {anterior && (
                <button type="button" className="botao-texto" onClick={() => abrirAcao('voltar')}>
                  Voltar para {ROTULO_ETAPA[anterior]}
                </button>
              )}
              {proxima && (
                <button type="button" className="botao-texto" onClick={avancar} disabled={avancando}>
                  Avançar para {ROTULO_ETAPA[proxima]}
                </button>
              )}
              <button type="button" className="botao-texto" onClick={() => setEditando(true)}>
                Editar dados
              </button>
              <button type="button" className="botao-texto" onClick={() => abrirAcao('arquivar')}>
                Arquivar
              </button>
            </>
          )}
        </span>
      </div>
      {arquivado && projeto.arquivadoEm && (
        <p role="status" className="faixa-arquivado">
          Projeto arquivado em {dataBR(projeto.arquivadoEm.slice(0, 10))}. Fica só para consulta até você trazê-lo de volta.
        </p>
      )}
      <section className="projeto-cabeca" aria-label="Dados do projeto">
        <Planta projeto={projeto} />
        <div className="projeto-dados">
          <div className="projeto-titulo">
            <h1>{projeto.nome}</h1>
            {projeto.tipo && <p className="secundario">{projeto.tipo}</p>}
          </div>
          <dl className="projeto-fatos">
            <div>
              <dt>Cliente</dt>
              <dd>{c.nome}</dd>
            </div>
            <div>
              <dt>Área</dt>
              <dd>{area(projeto.areaM2)}</dd>
            </div>
            <div>
              <dt>Local</dt>
              <dd>{projeto.local ?? '—'}</dd>
            </div>
            <div>
              <dt>Próximo marco</dt>
              <dd className={vencido(projeto) ? 'vencido' : undefined}>
                {marcoTexto(projeto)}
                {vencido(projeto) && ' (vencido)'}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <ol className="faixa-etapas" aria-label="Etapas">
        {ETAPAS.map((e) => {
          const s = situacaoEtapa(e, projeto.etapa)
          return (
            <li
              key={e}
              className={s === 'Concluída' ? 'faixa-feita' : s === 'Em andamento' ? 'faixa-atual' : undefined}
              aria-current={s === 'Em andamento' ? 'step' : undefined}
            >
              <strong>{ROTULO_ETAPA[e]}</strong>
              <span>{s}</span>
            </li>
          )
        })}
      </ol>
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
      {acao && (
        <Confirmar
          titulo={acao === 'voltar' ? 'Voltar etapa' : acao === 'arquivar' ? 'Arquivar projeto' : 'Trazer de volta'}
          texto={
            acao === 'voltar' && anterior
              ? `Voltar de ${ROTULO_ETAPA[projeto.etapa]} para ${ROTULO_ETAPA[anterior]}. Arquivos, trabalhos dos agentes, tarefas e contas ficam como estão.`
              : acao === 'arquivar'
                ? 'O projeto sai das listas e fica só para consulta. Dá para trazer de volta depois.'
                : projeto.cliente.arquivadoEm
                  ? `O projeto volta para as listas, do jeito que estava. O cliente ${c.nome} também volta, porque está arquivado.`
                  : 'O projeto volta para as listas, do jeito que estava.'
          }
          rotulo={acao === 'voltar' ? 'Voltar etapa' : acao === 'arquivar' ? 'Arquivar' : 'Trazer de volta'}
          erro={erroAcao}
          enviando={executando}
          aoConfirmar={confirmarAcao}
          aoFechar={() => setAcao(null)}
        />
      )}
      {editando && (
        <EditarDados
          projeto={projeto}
          aoFechar={() => setEditando(false)}
          aoSalvar={(p) => {
            setProjeto(p)
            setEditando(false)
          }}
        />
      )}

      <div className="abas" role="tablist" aria-label="Seções do projeto">
        {(
          [
            ['resumo', 'Visão geral'],
            ['arquivos', 'Arquivos'],
            ['agentes', 'Agentes'],
            ...(titular ? ([['financeiro', 'Financeiro']] as const) : []),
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
        {aba === 'arquivos' && <AbaArquivos projeto={projeto} aoMudarProjeto={setProjeto} />}
        {aba === 'agentes' && <AbaAgentes projetoId={projeto.id} somenteLeitura={arquivado} />}
        {aba === 'financeiro' && <FinanceiroProjeto projeto={projeto} />}
        {aba === 'resumo' && <VisaoGeralProjeto projeto={projeto} />}
      </div>
    </>
  )
}
