import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'

const FOCAVEIS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

type Props = {
  titulo: string
  apoio?: string // linha menor embaixo do título
  aoFechar: () => void
  lateral?: boolean
  base?: boolean // encostada embaixo, como "Mais áreas" no celular
  children: ReactNode
}

// Janela única do sistema (Novo e avisos): fecha com Esc, clique fora e "Fechar";
// o foco entra nela, Tab fica dentro e o foco volta ao botão que abriu.
export default function Janela({ titulo, apoio, aoFechar, lateral, base, children }: Props) {
  const caixa = useRef<HTMLDivElement>(null)
  const fechar = useRef(aoFechar)
  const apertouNoFundo = useRef(false)

  useEffect(() => {
    fechar.current = aoFechar
  })

  useEffect(() => {
    const origem = document.activeElement as HTMLElement | null
    const dentro = caixa.current?.querySelectorAll<HTMLElement>('input, select, textarea, a[href], button')
    const primeiro = Array.from(dentro ?? []).find((e) => e.getAttribute('aria-label') !== 'Fechar')
    ;(primeiro ?? caixa.current)?.focus()
    const tecla = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') fechar.current()
    }
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('keydown', tecla)
      if (origem && origem.isConnected) origem.focus()
    }
  }, [])

  function prender(e: KeyboardEvent) {
    if (e.key !== 'Tab' || !caixa.current) return
    const itens = Array.from(caixa.current.querySelectorAll<HTMLElement>(FOCAVEIS)).filter((x) => x.offsetParent !== null)
    if (itens.length === 0) {
      e.preventDefault()
      caixa.current.focus()
      return
    }
    const primeiro = itens[0]
    const ultimo = itens[itens.length - 1]
    const ativo = document.activeElement
    if (e.shiftKey && (ativo === primeiro || ativo === caixa.current)) {
      e.preventDefault()
      ultimo.focus()
    } else if (!e.shiftKey && ativo === ultimo) {
      e.preventDefault()
      primeiro.focus()
    }
  }

  return (
    <div
      className={lateral ? 'janela-fundo janela-fundo-lateral' : base ? 'janela-fundo janela-fundo-base' : 'janela-fundo'}
      onMouseDown={(e) => {
        apertouNoFundo.current = e.target === e.currentTarget
      }}
      onClick={(e) => {
        // só fecha se o clique começou e terminou fora da janela (arrastar texto para fora não fecha)
        if (apertouNoFundo.current && e.target === e.currentTarget) aoFechar()
        apertouNoFundo.current = false
      }}
    >
      <div
        ref={caixa}
        className={lateral ? 'janela janela-lateral' : 'janela'}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
        onKeyDown={prender}
      >
        <div className="janela-topo">
          <div>
            <h2>{titulo}</h2>
            {apoio && <p className="secundario">{apoio}</p>}
          </div>
          <button type="button" className="janela-fechar" aria-label="Fechar" onClick={aoFechar}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
