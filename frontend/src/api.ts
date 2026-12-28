export type Papel = 'TITULAR' | 'EQUIPE'

export type Usuario = {
  id: string
  nome: string
  email: string
  papel: Papel
  escritorio: string
}

export type Resposta = {
  status: number
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  corpo: any
}

export const MSG_ERRO_GERAL = 'Algo deu errado. Tente de novo'

export async function chamar(url: string, metodo = 'GET', corpo?: unknown): Promise<Resposta> {
  try {
    const r = await fetch(url, {
      method: metodo,
      headers: corpo === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
    const texto = await r.text()
    let json: unknown = null
    try {
      json = texto ? JSON.parse(texto) : null
    } catch {
      json = null
    }
    return { status: r.status, corpo: json }
  } catch {
    return { status: 0, corpo: null }
  }
}

export function errosDeCampo(r: Resposta): Record<string, string> {
  return r.status === 400 && r.corpo?.campos ? r.corpo.campos : {}
}
