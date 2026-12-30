import { useState } from 'react'
import { Link } from 'react-router'
import { chamar, MSG_ERRO_GERAL } from '../api'
import { abrivel, agente, AGENTES, MSG_MUDOU, ROTULO_ESTADO, useEstudio, type Trabalho } from './dadosEstudio'
import { ROTULO_ETAPA } from './etapas'
import ParaEExcluir from './ParaEExcluir'
import PedirTrabalho from './PedirTrabalho'
import { dizer } from './Recado'

function Principal({ t, aoMudar }: { t: Trabalho; aoMudar: () => Promise<void> }) {
  // O pedido do Instagram é refeito na tela Instagram: aqui "tentar" não vale para ele
  if ((t.estado === 'FALHOU' || t.estado === 'PARADO') && t.agente === 'instagram') return null
  if (t.estado === 'FALHOU' || t.estado === 'PARADO') {
    return (
      <button
        type="button"
        className="botao-claro"
        aria-label={`Tentar de novo: ${t.titulo}`}
        onClick={async () => {
          const r = await chamar(`/api/estudio/trabalhos/${t.id}/tentar`, 'POST')
          dizer(r.status === 200 ? 'Pedido enviado ao agente' : r.status === 409 ? MSG_MUDOU : MSG_ERRO_GERAL)
          await aoMudar()
        }}
      >
        Tentar de novo
      </button>
    )
  }
  if (!abrivel(t)) return null
  const acao = t.estado === 'PRONTO' ? 'Conferir' : 'Abrir'
  return (
    <Link to={`/estudio/${t.id}`} className="botao-claro botao-link" aria-label={`${acao}: ${t.titulo}`}>
      {acao}
    </Link>
  )
}

export function AcaoDoTrabalho({ t, aoMudar }: { t: Trabalho; aoMudar: () => Promise<void> }) {
  return (
    <>
      <Principal t={t} aoMudar={aoMudar} />
      <ParaEExcluir t={t} aoMudar={aoMudar} />
    </>
  )
}

export default function Estudio() {
  const { dados, falhou, atualizar } = useEstudio()
  const [pedindo, setPedindo] = useState<{ agente: string; projeto?: string } | null>(null)
  const esperando = dados?.trabalhos.some((t) => t.estado === 'ANDANDO' || t.estado === 'DEVOLVIDO')

  return (
    <div className="estudio">
      <header>
        <h1>Estúdio de agentes</h1>
        <p className="secundario">Você pede, o agente entrega um rascunho e nada vale antes da sua aprovação.</p>
      </header>

      {dados && !dados.ligado && (
        <p className="estudio-desligado" role="note">
          Os agentes estão desligados neste computador. Abra o sistema pelo arquivo <strong>Archmind</strong> para ligar
          {esperando ? ': os pedidos em andamento continuam na fila.' : '.'}
        </p>
      )}

      <section aria-labelledby="t-trabalhos">
        <h2 id="t-trabalhos">Trabalhos</h2>
        <div className="quadro">
          {!dados && !falhou && <p role="status">Carregando...</p>}
          {!dados && falhou && (
            <p role="alert" className="erro-form">
              {MSG_ERRO_GERAL}
            </p>
          )}
          {dados?.trabalhos.length === 0 && <p className="secundario">Nenhum trabalho ainda. Escolha um agente e faça o primeiro pedido.</p>}
          {dados && dados.trabalhos.length > 0 && (
            <ul aria-label="Trabalhos dos agentes">
              {dados.trabalhos.map((t) => (
                <li key={t.id}>
                  <div className="trabalho-info">
                    <strong className="trabalho-titulo">{t.titulo}</strong>
                    <span className="secundario">
                      {agente(t.agente)?.trabalho} · {t.projeto?.nome ?? 'Escritório'}
                    </span>
                  </div>
                  <div className={`trabalho-estado estado-${t.estado.toLowerCase()}`}>
                    {ROTULO_ESTADO[t.estado]}
                    {(t.estado === 'ANDANDO' || t.estado === 'DEVOLVIDO') && t.passo && <span>{t.passo}</span>}
                    {t.estado === 'FALHOU' && t.erro && <span>{t.erro}</span>}
                    {t.estado === 'PARADO' && <span>Você parou este trabalho.</span>}
                  </div>
                  <div className="trabalho-acao">
                    <AcaoDoTrabalho t={t} aoMudar={atualizar} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="t-agentes">
        <h2 id="t-agentes">Agentes</h2>
        <ul className="agentes" aria-label="Agentes">
          {AGENTES.map((a) => {
            const hora = dados?.sugestoes[a.id]
            return (
              <li key={a.id}>
                <strong className="agente-nome">{a.nome}</strong>
                <div className="agente-faz">
                  <div>{a.faz}</div>
                  <div className="secundario">Precisa de {a.precisa}</div>
                  {hora && (
                    <div className="agente-hora">
                      Hora de chamar: {hora.projeto} está em {ROTULO_ETAPA[hora.etapa]}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="botao-claro"
                  aria-label={`Pedir trabalho: ${a.nome}`}
                  onClick={() => setPedindo({ agente: a.id, projeto: hora?.projetoId })}
                >
                  Pedir trabalho
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      {pedindo && (
        <PedirTrabalho
          agenteInicial={pedindo.agente}
          projetoInicial={pedindo.projeto}
          aoFechar={() => setPedindo(null)}
          aoPedir={() => {
            setPedindo(null)
            void atualizar()
          }}
        />
      )}
    </div>
  )
}
