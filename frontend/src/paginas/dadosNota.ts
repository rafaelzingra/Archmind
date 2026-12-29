import { detalheDaConta, type Conta } from './dinheiro'

export const NUMERO_MAXIMO = 30
export const PDF_MAXIMO_BYTES = 50 * 1024 * 1024
export const MSG_NUMERO = 'Informe o número da nota (até 30 caracteres)'
export const MSG_PDF = 'Envie um arquivo PDF'
export const MSG_PDF_GRANDE = 'O PDF passa do limite'
export const MSG_CONTA_MUDOU = 'A conta mudou. Atualizamos a lista.'
export const PORTAL_NACIONAL = 'https://www.nfse.gov.br'

// "Emitir nota fiscal" só aparece para conta a receber já baixada e sem nota (R1).
export function podeEmitirNota(c: Conta): boolean {
  return c.tipo === 'RECEBER' && c.baixada && !c.nota
}

export function textoServico(c: Conta): string {
  return `Projeto de arquitetura, ${detalheDaConta(c)}`
}

export function erroNumero(numero: string): string {
  const n = numero.trim()
  return n.length >= 1 && n.length <= NUMERO_MAXIMO ? '' : MSG_NUMERO
}

export function erroArquivo(arquivo: { name: string; size: number } | null): string {
  if (!arquivo) return ''
  if (!arquivo.name.toLowerCase().endsWith('.pdf')) return MSG_PDF
  if (arquivo.size > PDF_MAXIMO_BYTES) return MSG_PDF_GRANDE
  return ''
}

export function dataDoRegistro(iso: string): string {
  const d = new Date(iso)
  const p = (v: number) => String(v).padStart(2, '0')
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`
}
