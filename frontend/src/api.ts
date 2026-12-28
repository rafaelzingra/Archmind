export type Papel = 'TITULAR' | 'EQUIPE'

export type Usuario = {
  id: string
  nome: string
  email: string
  papel: Papel
  escritorio: string
  semLogin?: boolean
}

export type Resposta = {
  status: number
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  corpo: any
}

export const MSG_ERRO_GERAL = 'Algo deu errado. Tente de novo'

let aoExpirar: (() => void) | null = null

export function definirAoExpirar(f: (() => void) | null) {
  aoExpirar = f
}

// 401 nestes endereços é resposta normal de entrada/cadastro, não sessão vencida
const SEM_EXPIRAR = ['/api/sessao', '/api/conta', '/api/convites', '/api/entrada']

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
    if (r.status === 401 && !SEM_EXPIRAR.some((u) => url.startsWith(u))) aoExpirar?.()
    return { status: r.status, corpo: json }
  } catch {
    return { status: 0, corpo: null }
  }
}

export function errosDeCampo(r: Resposta): Record<string, string> {
  return r.status === 400 && r.corpo?.campos ? r.corpo.campos : {}
}

export async function enviarArquivo(url: string, arquivo: File): Promise<Resposta> {
  try {
    const dados = new FormData()
    dados.append('arquivo', arquivo, arquivo.name)
    const r = await fetch(url, { method: 'POST', body: dados })
    const texto = await r.text()
    let json: unknown = null
    try {
      json = texto ? JSON.parse(texto) : null
    } catch {
      json = null
    }
    if (r.status === 401) aoExpirar?.()
    return { status: r.status, corpo: json }
  } catch {
    return { status: 0, corpo: null }
  }
}

export async function enviarFormulario(url: string, dados: FormData): Promise<Resposta> {
  try {
    const r = await fetch(url, { method: 'POST', body: dados })
    const texto = await r.text()
    let json: unknown = null
    try {
      json = texto ? JSON.parse(texto) : null
    } catch {
      json = null
    }
    if (r.status === 401) aoExpirar?.()
    return { status: r.status, corpo: json }
  } catch {
    return { status: 0, corpo: null }
  }
}
