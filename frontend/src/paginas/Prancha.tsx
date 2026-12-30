import { useEffect, useRef, useState } from 'react'
import * as pdfjs from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { Achado, Decisao } from './dadosEstudio'
import { extensaoDe } from './arquivos'

pdfjs.GlobalWorkerOptions.workerSrc = worker

const LARGURA_PX = 1800

/** Domínio de um endereço https; qualquer outra coisa (ou endereço quebrado) não vira link. */
function dominioHttps(url: unknown): string | null {
  if (typeof url !== 'string') return null
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && u.hostname ? u.hostname : null
  } catch {
    return null
  }
}

type Ligacao = { url: string; dominio: string; esquerda: number; topo: number; largura: number; altura: number }

function PaginaDePdf({ url, pagina, aoFalhar, aoPronto, comLinks }: { url: string; pagina: number; aoFalhar: () => void; aoPronto?: () => void; comLinks?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [links, setLinks] = useState<Ligacao[]>([])
  useEffect(() => {
    let ativo = true
    const carga = pdfjs.getDocument({ url })
    void (async () => {
      try {
        const doc = await carga.promise
        const p = await doc.getPage(Math.min(pagina, doc.numPages))
        const base = p.getViewport({ scale: 1 })
        const viewport = p.getViewport({ scale: LARGURA_PX / base.width })
        const canvas = ref.current
        if (!ativo || !canvas) return
        canvas.width = viewport.width
        canvas.height = viewport.height
        await p.render({ canvas, viewport }).promise
        if (comLinks && ativo) {
          // Só https vira link: o PDF é do agente e não pode levar a outro lugar
          const notas = await p.getAnnotations()
          setLinks(
            notas
              .filter((a) => a.subtype === 'Link' && dominioHttps(a.url) !== null && a.rect)
              .map((a) => {
                const [ra, rb, rc, rd] = a.rect
                const [m0, m1, m2, m3, m4, m5] = viewport.transform
                const x1 = m0 * ra + m2 * rb + m4
                const y1 = m1 * ra + m3 * rb + m5
                const x2 = m0 * rc + m2 * rd + m4
                const y2 = m1 * rc + m3 * rd + m5
                return {
                  url: a.url as string,
                  dominio: dominioHttps(a.url) as string,
                  esquerda: (Math.min(x1, x2) / viewport.width) * 100,
                  topo: (Math.min(y1, y2) / viewport.height) * 100,
                  largura: (Math.abs(x2 - x1) / viewport.width) * 100,
                  altura: (Math.abs(y2 - y1) / viewport.height) * 100,
                }
              }),
          )
        }
        if (ativo) aoPronto?.()
      } catch {
        if (ativo) aoFalhar()
      }
    })()
    return () => {
      ativo = false
      void carga.destroy()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, pagina])
  return (
    <>
      <canvas ref={ref} />
      {links.map((l, i) => (
        <a
          key={i}
          className="prancha-link"
          href={l.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Abrir ${l.dominio} em outra aba`}
          style={{ left: `${l.esquerda}%`, top: `${l.topo}%`, width: `${l.largura}%`, height: `${l.altura}%` }}
        />
      ))}
    </>
  )
}

type PropsDoAchado = {
  url?: undefined
  trabalhoId: string
  achados: Achado[]
  foco: Achado
  decisoes: Record<string, Decisao>
  aoFocar: (n: number) => void
}
/** O caderno do trabalho: um PDF inteiro, sem achados, uma página por vez. */
type PropsDoCaderno = { url: string; pagina: number; legenda: string; textoFalha: string }

/** A prancha do achado escolhido, com o número de cada achado em cima do ponto, ou uma página do caderno. */
export default function Prancha(props: PropsDoAchado | PropsDoCaderno) {
  if (props.url !== undefined) return <PaginaDoCaderno {...props} />
  return <PranchaDoAchado {...props} />
}

function PaginaDoCaderno({ url, pagina, legenda, textoFalha }: PropsDoCaderno) {
  const [falhou, setFalhou] = useState(false)
  const [pronta, setPronta] = useState(false)
  return (
    <figure className="prancha">
      {falhou ? (
        <p className="secundario prancha-aviso" role="alert">
          {textoFalha}
        </p>
      ) : (
        <div className={pronta ? 'prancha-folha' : 'prancha-folha prancha-carregando'} role="group" aria-label={legenda}>
          {!pronta && (
            <p role="status" className="secundario prancha-aviso">
              Carregando o caderno...
            </p>
          )}
          <PaginaDePdf key={`${url}#${pagina}`} url={url} pagina={pagina} aoFalhar={() => setFalhou(true)} aoPronto={() => setPronta(true)} comLinks />
        </div>
      )}
      <figcaption className="secundario">{legenda}</figcaption>
    </figure>
  )
}

function PranchaDoAchado({ trabalhoId, achados, foco, decisoes, aoFocar }: PropsDoAchado) {
  const [falhou, setFalhou] = useState('')
  const f = foco.arquivo
  if (!f) return <p className="secundario prancha-aviso">Este ponto não está ligado a uma prancha.</p>
  const url = `/api/estudio/trabalhos/${trabalhoId}/arquivos/${f.id}/${f.numero}`
  const chave = `${url}#${foco.pagina}`
  const daPagina = achados.filter((a) => a.arquivo?.id === f.id && a.pagina === foco.pagina)
  return (
    <figure className="prancha">
      {falhou === chave ? (
        <p className="secundario prancha-aviso">Não consegui mostrar esta prancha. Abra o arquivo na aba Arquivos do projeto.</p>
      ) : (
        <div className="prancha-folha" role="group" aria-label={`${f.nome}, página ${foco.pagina}, com os apontamentos numerados`}>
          {extensaoDe(f.nome) === 'pdf' ? (
            <PaginaDePdf key={chave} url={url} pagina={foco.pagina} aoFalhar={() => setFalhou(chave)} />
          ) : (
            <img src={url} alt="" onError={() => setFalhou(chave)} />
          )}
          {daPagina.map((a) => (
            <button
              key={a.n}
              type="button"
              className={`pino${a.n === foco.n ? ' pino-foco' : ''}${decisoes[a.n] ? ' pino-decidido' : ''}`}
              style={{ left: `${a.x}%`, top: `${a.y}%` }}
              aria-label={`Apontamento ${a.n}: ${a.titulo}`}
              onClick={() => aoFocar(a.n)}
            >
              {a.n}
            </button>
          ))}
        </div>
      )}
      <figcaption className="secundario">
        {f.nome}, versão {f.numero}, página {foco.pagina}
      </figcaption>
    </figure>
  )
}
