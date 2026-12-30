import { useEffect, useRef, useState } from 'react'

/**
 * 3D navegável escrito pelo agente. O código dele roda em um quadro sem rede, sem sessão e sem acesso
 * ao sistema (`sandbox` só com scripts). A tela manda a cena e só escuta se deu certo.
 */
export default function Cena({ codigo }: { codigo: string }) {
  const caixa = useRef<HTMLElement>(null)
  const quadro = useRef<HTMLIFrameElement>(null)
  const [cheia, setCheia] = useState(false)

  useEffect(() => {
    const ouvir = (e: MessageEvent) => {
      const janela = quadro.current?.contentWindow
      if (janela && e.source === janela && e.data?.tipo === 'pronto') janela.postMessage({ tipo: 'cena', codigo }, '*')
    }
    const mudou = () => setCheia(document.fullscreenElement !== null && document.fullscreenElement === caixa.current)
    window.addEventListener('message', ouvir)
    document.addEventListener('fullscreenchange', mudou)
    return () => {
      window.removeEventListener('message', ouvir)
      document.removeEventListener('fullscreenchange', mudou)
    }
  }, [codigo])

  return (
    <section className="quadro cena-3d" ref={caixa} aria-label="3D do ambiente">
      <iframe ref={quadro} title="3D do ambiente" src="/palco.html" sandbox="allow-scripts" />
      {document.fullscreenEnabled && (
        <button
          type="button"
          className="botao-claro cena-ampliar"
          onClick={() => void (cheia ? document.exitFullscreen() : caixa.current?.requestFullscreen())}
        >
          {cheia ? 'Sair da tela cheia' : 'Tela cheia'}
        </button>
      )}
    </section>
  )
}
