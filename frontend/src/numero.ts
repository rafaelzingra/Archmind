// Número digitado no formato brasileiro: "1.234,5" -> 1234.5, "1.200" -> 1200, "120.5" -> 120.5. null se inválido.
export function numeroBR(texto: string): number | null {
  const t = texto.trim()
  const milhar = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)
  if (!milhar && !/^\d+([.,]\d+)?$/.test(t)) return null
  return Number((milhar ? t.replaceAll('.', '') : t).replace(',', '.'))
}
