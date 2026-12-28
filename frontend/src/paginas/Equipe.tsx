import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { chamar, errosDeCampo, MSG_ERRO_GERAL, type Papel } from '../api'
import Campo from './Campo'

type Membro = { id: string; nome: string; email: string; papel: Papel }
type Convite = { id: string; email: string; papel: Papel; expiraEm: string }

const ROTULO: Record<Papel, string> = { TITULAR: 'Titular', EQUIPE: 'Equipe' }

function dataCurta(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')
}

export default function Equipe() {
  const [membros, setMembros] = useState<Membro[]>([])
  const [convites, setConvites] = useState<Convite[]>([])
  const [carregando, setCarregando] = useState(true)
  const [falhou, setFalhou] = useState(false)
  const [email, setEmail] = useState('')
  const [papel, setPapel] = useState<Papel>('EQUIPE')
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const [link, setLink] = useState('')
  const [copiado, setCopiado] = useState(false)

  const carregar = useCallback(async () => {
    const r = await chamar('/api/equipe')
    if (r.status === 200) {
      setMembros(r.corpo.membros)
      setConvites(r.corpo.convites)
      setFalhou(false)
    } else setFalhou(true)
    setCarregando(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar()
  }, [carregar])

  async function convidar(e: FormEvent) {
    e.preventDefault()
    setCampos({})
    setErro('')
    setLink('')
    setCopiado(false)
    const r = await chamar('/api/equipe/convites', 'POST', { email, papel })
    if (r.status === 201) {
      setLink(`${window.location.origin}/convite/${r.corpo.token}`)
      setEmail('')
      await carregar()
    } else if (r.status === 400) setCampos(errosDeCampo(r))
    else if (r.status === 409) setErro('Esse e-mail já tem acesso')
    else setErro(MSG_ERRO_GERAL)
  }

  async function revogar(id: string) {
    const r = await chamar(`/api/equipe/convites/${id}`, 'DELETE')
    if (r.status === 204 || r.status === 404) await carregar()
    else setErro(MSG_ERRO_GERAL)
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link)
      setCopiado(true)
    } catch {
      setCopiado(false)
    }
  }

  return (
    <>
      <h1>Equipe</h1>

      <section className="bloco" aria-labelledby="t-convidar">
        <h2 id="t-convidar">Convidar</h2>
        <form onSubmit={convidar} noValidate>
          <Campo rotulo="E-mail da pessoa" type="email" value={email} onChange={(e) => setEmail(e.target.value)} erro={campos.email} />
          <div className="campo">
            <label htmlFor="papel-convite">Papel</label>
            <select id="papel-convite" value={papel} onChange={(e) => setPapel(e.target.value as Papel)}>
              <option value="EQUIPE">Equipe</option>
              <option value="TITULAR">Titular</option>
            </select>
          </div>
          {erro && (
            <p role="alert" className="erro-form">
              {erro}
            </p>
          )}
          <button type="submit" className="botao">
            Gerar convite
          </button>
        </form>
        {link && (
          <div className="link-convite">
            <p className="secundario">Copie o link e envie para a pessoa. Ele vale por 7 dias e só aparece agora.</p>
            <input readOnly value={link} aria-label="Link do convite" onFocus={(e) => e.target.select()} />
            <button type="button" className="botao" onClick={copiar}>
              {copiado ? 'Copiado' : 'Copiar'}
            </button>
          </div>
        )}
      </section>

      {carregando && <p role="status">Verificando...</p>}
      {falhou && <p role="alert">{MSG_ERRO_GERAL}</p>}

      {!carregando && !falhou && (
        <>
          <section className="bloco" aria-labelledby="t-membros">
            <h2 id="t-membros">Membros</h2>
            <ul className="lista">
              {membros.map((m) => (
                <li key={m.id}>
                  <span>
                    <strong>{m.nome}</strong> <span className="secundario">{m.email}</span>
                  </span>
                  <span className="etiqueta">{ROTULO[m.papel]}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="bloco" aria-labelledby="t-convites">
            <h2 id="t-convites">Convites pendentes</h2>
            {convites.length === 0 ? (
              <p className="secundario">Nenhum convite pendente</p>
            ) : (
              <ul className="lista">
                {convites.map((c) => (
                  <li key={c.id}>
                    <span>
                      <strong>{c.email}</strong>{' '}
                      <span className="secundario">
                        {ROTULO[c.papel]} · vence em {dataCurta(c.expiraEm)}
                      </span>
                    </span>
                    <button type="button" className="botao-claro" onClick={() => revogar(c.id)} aria-label={`Revogar convite de ${c.email}`}>
                      Revogar
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  )
}
