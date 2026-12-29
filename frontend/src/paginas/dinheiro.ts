export type Nota = { numero: string; registradaEm: string; temPdf: boolean }

export type Conta = {
  id: string
  tipo: 'PAGAR' | 'RECEBER'
  descricao: string
  contraparte: string | null
  nome: string
  valorCentavos: number
  vencimento: string
  baixada: boolean
  projeto: { id: string; nome: string; cliente: string } | null
  parcela: { numero: number; total: number } | null
  nota: Nota | null
}

const LIMITE_CENTAVOS = 999_999_999

// Valor digitado em reais -> centavos inteiros, por texto (sem parseFloat). null se inválido.
export function centavosDe(texto: string): number | null {
  const t = texto.replace(/^\s*R\$/i, '').trim()
  const milhar = (s: string) => /^\d{1,3}(\.\d{3})+$/.test(s)
  let inteiro: string
  let decimal = ''
  if (t.includes(',')) {
    const partes = t.split(',')
    if (partes.length !== 2 || !/^\d{1,2}$/.test(partes[1])) return null
    inteiro = partes[0]
    decimal = partes[1]
    if (!/^\d+$/.test(inteiro) && !milhar(inteiro)) return null
    inteiro = inteiro.replaceAll('.', '')
  } else if (/^\d+\.\d{2}$/.test(t)) {
    ;[inteiro, decimal] = t.split('.')
  } else if (/^\d+$/.test(t) || milhar(t)) {
    inteiro = t.replaceAll('.', '')
  } else return null
  if (inteiro.length > 12) return null
  const centavos = Number(inteiro) * 100 + Number(decimal.padEnd(2, '0'))
  return centavos >= 1 && centavos <= LIMITE_CENTAVOS ? centavos : null
}

export function reais(centavos: number): string {
  const f = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: centavos % 100 === 0 ? 0 : 2,
  })
  return f.format(centavos / 100).replaceAll(' ', ' ')
}

export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

export function mesValido(m: string | null): m is string {
  return m !== null && /^\d{4}-(0[1-9]|1[0-2])$/.test(m)
}

export function tituloMes(mes: string): string {
  const [a, m] = mes.split('-')
  const nome = MESES[Number(m) - 1]
  return `${nome[0].toUpperCase()}${nome.slice(1)} de ${a}`
}

export function somarMeses(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number)
  const total = a * 12 + (m - 1) + n
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`
}

export function diaCurto(iso: string): string {
  const [, m, d] = iso.split('-')
  return `${Number(d)} ${MESES[Number(m) - 1].slice(0, 3)}`
}

export function somarDias(iso: string, n: number): string {
  const [a, m, d] = iso.split('-').map(Number)
  const x = new Date(a, m - 1, d + n)
  const p = (v: number) => String(v).padStart(2, '0')
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`
}

export function emAtraso(c: Conta, hoje: string): boolean {
  return !c.baixada && c.vencimento < hoje
}

export function totaisDoMes(contas: Conta[], mes: string) {
  const t = { recebido: 0, aReceber: 0, pago: 0, aPagar: 0 }
  for (const c of contas) {
    if (!c.vencimento.startsWith(mes)) continue
    if (c.tipo === 'RECEBER') t[c.baixada ? 'recebido' : 'aReceber'] += c.valorCentavos
    else t[c.baixada ? 'pago' : 'aPagar'] += c.valorCentavos
  }
  return { ...t, saldo: t.recebido + t.aReceber - t.pago - t.aPagar }
}

export function resumo(contas: Conta[], hoje: string) {
  const fim = somarDias(hoje, 6)
  const r = { vencidasReceber: [0, 0], vencidasPagar: [0, 0], proximas: 0 }
  for (const c of contas) {
    if (c.baixada) continue
    if (c.vencimento < hoje) {
      const alvo = c.tipo === 'RECEBER' ? r.vencidasReceber : r.vencidasPagar
      alvo[0] += 1
      alvo[1] += c.valorCentavos
    } else if (c.vencimento <= fim) r.proximas += 1
  }
  return r
}

// Do que se trata a conta: "Casa Jatobá, parcela 3 de 5"; sem projeto, a descrição.
export function detalheDaConta(c: Conta): string {
  const parcela = c.parcela ? `, parcela ${c.parcela.numero} de ${c.parcela.total}` : ''
  return `${c.projeto?.nome ?? c.descricao}${parcela}`
}
