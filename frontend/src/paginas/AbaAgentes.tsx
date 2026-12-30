import { useState } from 'react'
import { MSG_ERRO_GERAL } from '../api'
import { agente, ROTULO_ESTADO, useEstudio } from './dadosEstudio'
import { AcaoDoTrabalho } from './Estudio'
import PedirTrabalho from './PedirTrabalho'

export default function AbaAgentes({ projetoId, somenteLeitura = false }: { projetoId: string; somenteLeitura?: boolean }) {
  const { dados, falhou, atualizar } = useEstudio()
  const [pedindo, setPedindo] = useState(false)
  const trabalhos = dados?.trabalhos.filter((t) => t.projeto?.id === projetoId)
  const hora = Object.entries(dados?.sugestoes ?? {}).find(([, s]) => s.projetoId === projetoId)?.[0]

  return (
    <section className="quadro" aria-labelledby="t-trabalhos-projeto">
      <div className="quadro-topo">
        <h2 id="t-trabalhos-projeto">Trabalhos dos agentes</h2>
        {!somenteLeitura && (
          <button type="button" className="botao" onClick={() => setPedindo(true)}>
            Pedir trabalho
          </button>
        )}
      </div>
      {!trabalhos && !falhou && <p role="status">Carregando...</p>}
      {!trabalhos && falhou && (
        <p role="alert" className="erro-form">
          {MSG_ERRO_GERAL}
        </p>
      )}
      {trabalhos?.length === 0 && <p className="secundario">Nenhum agente trabalhou neste projeto ainda</p>}
      {trabalhos && trabalhos.length > 0 && (
        <ul aria-label="Trabalhos deste projeto">
          {trabalhos.map((t) => (
            <li key={t.id}>
              <div className="trabalho-info">
                <strong className="trabalho-titulo">{t.titulo}</strong>
                <span className="secundario">
                  {agente(t.agente)?.trabalho} · <span className={`estado-${t.estado.toLowerCase()}`}>{ROTULO_ESTADO[t.estado]}</span>
                  {t.estado === 'PARADO' && '. Você parou este trabalho.'}
                </span>
              </div>
              {!somenteLeitura && (
                <div className="trabalho-acao">
                  <AcaoDoTrabalho t={t} aoMudar={atualizar} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {pedindo && (
        <PedirTrabalho
          agenteInicial={hora}
          projetoInicial={projetoId}
          aoFechar={() => setPedindo(false)}
          aoPedir={() => {
            setPedindo(false)
            void atualizar()
          }}
        />
      )}
    </section>
  )
}
