import type { Page } from '@playwright/test'

export const TITULAR = { id: '1', nome: 'Ana', email: 'ana@studio.com', papel: 'TITULAR', escritorio: 'Studio Teste' }
export const EQUIPE = { id: '2', nome: 'Bia', email: 'bia@studio.com', papel: 'EQUIPE', escritorio: 'Studio Teste' }
const AGORA = new Date(2027, 0, 13, 10, 0, 0)
const INICIOS = ['2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11']

export type Cena = { quando: string; texto: string }
export type Ideia = { n: number; titulo: string; formato: string; motivo: string; cenas: Cena[] }
export type Sug = {
  id: string
  estado: 'ANDANDO' | 'PRONTO' | 'DEVOLVIDO' | 'FALHOU' | 'PARADO'
  passo: string | null
  erro: string | null
  rodada: number
  assunto: string | null
  ligado: boolean
  ideias: Ideia[] | null
}

export const IDEIAS: Ideia[] = [
  {
    n: 1,
    titulo: 'Home office dentro de 60 m²',
    formato: 'Reels de 30 segundos',
    motivo: 'O apartamento de 60 m² do escritório tem a cama embutida que esconde o home office: mostra uma solução que o seguidor quer copiar.',
    cenas: [
      { quando: '0 a 3 s', texto: 'Quarto de hóspedes fechado, a cama embutida aparece.' },
      { quando: '3 a 12 s', texto: 'A cama sobe e a bancada de trabalho se revela.' },
      { quando: '12 a 30 s', texto: 'Planta rápida com as medidas e o convite para salvar.' },
    ],
  },
  {
    n: 2,
    titulo: 'Antes e depois da cozinha',
    formato: 'Carrossel de 6 slides',
    motivo: 'O antes e depois teve o dobro de visualizações do carrossel nos números que você informou.',
    cenas: [
      { quando: 'Slide 1', texto: 'Foto do antes, com a frase "Cozinha fechada".' },
      { quando: 'Slide 2', texto: 'Foto do depois, integrada à sala.' },
    ],
  },
  {
    n: 3,
    titulo: 'Bastidor da visita de obra',
    formato: 'Foto com legenda',
    motivo: 'Mostra o processo e aproxima o cliente de quem desenha.',
    cenas: [{ quando: 'Foto única', texto: 'A arquiteta na obra com a prancha na mão.' }],
  },
]

export function sugestao(estado: Sug['estado'], extra: Partial<Sug> = {}): Sug {
  return {
    id: 's1',
    estado,
    passo: estado === 'ANDANDO' ? 'Lendo os dados do escritório' : null,
    erro: null,
    rodada: 1,
    assunto: null,
    ligado: true,
    ideias: estado === 'PRONTO' ? IDEIAS : null,
    ...extra,
  }
}

export type Estado = {
  sugestao: Sug | null
  roteiros: { id: string; titulo: string; formato: string; cenas: Cena[]; tarefaId: string | null; fonte?: string }[]
  pedidos: { assunto?: string }[]
  aprovados: number[][]
  devolvidos: string[]
  parados: string[]
  excluidos: string[]
  outro409: boolean
}

export async function preparar(page: Page, inicial: { usuario?: typeof TITULAR; sugestao?: Sug | null } = {}) {
  const e: Estado = { sugestao: inicial.sugestao ?? null, roteiros: [], pedidos: [], aprovados: [], devolvidos: [], parados: [], excluidos: [], outro409: false }
  await page.clock.setFixedTime(AGORA)
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: inicial.usuario ?? TITULAR }))
  await page.route('**/api/instagram', (route) =>
    route.fulfill({
      status: 200,
      json: {
        semanas: INICIOS.map((inicio) => ({ inicio, fim: inicio, visualizacoes: null, seguidores: null, interacoes: null, visitasPerfil: null })),
        conta: { seguidores: null, seguidoresDiferenca: null, visualizacoes: null, interacoes: null, visitasPerfil: null },
        publicacoes: [],
        roteiros: e.roteiros,
        sugestao: e.sugestao,
        vazio: false,
      },
    }),
  )
  await page.route('**/api/instagram/sugestoes', (route) => {
    const corpo = route.request().postDataJSON()
    e.pedidos.push(corpo)
    if (e.sugestao && e.sugestao.estado !== 'FALHOU') return route.fulfill({ status: 409, json: { erro: 'sugestao_em_andamento' } })
    if ((corpo.assunto ?? '').length > 300) return route.fulfill({ status: 400, json: { erro: 'invalido', campos: { assunto: 'Escreva até 300 caracteres' } } })
    e.sugestao = sugestao('ANDANDO', { assunto: corpo.assunto || null })
    return route.fulfill({ status: 201, json: e.sugestao })
  })
  await page.route('**/api/instagram/sugestoes/*/aprovar', (route) => {
    const { ideias } = route.request().postDataJSON() as { ideias: number[] }
    e.aprovados.push(ideias)
    const aprovadas = e.sugestao?.ideias?.filter((i) => ideias.includes(i.n)) ?? []
    const novos = aprovadas.map((i) => ({ id: `r${i.n}`, titulo: i.titulo, formato: i.formato, cenas: i.cenas, tarefaId: null, fonte: 'AGENTE' }))
    e.roteiros = [...novos, ...e.roteiros]
    e.sugestao = null
    return route.fulfill({ status: 200, json: { roteiros: novos } })
  })
  await page.route('**/api/instagram/sugestoes/*/devolver', (route) => {
    const { comentario } = route.request().postDataJSON() as { comentario: string }
    e.devolvidos.push(comentario)
    e.sugestao = sugestao('DEVOLVIDO', { rodada: 2, passo: null })
    return route.fulfill({ status: 200, json: e.sugestao })
  })
  await page.route('**/api/estudio/trabalhos/*/parar', (route) => {
    e.parados.push(route.request().url().split('/').at(-2) ?? '')
    if (e.sugestao) e.sugestao = sugestao('PARADO', { passo: null })
    return route.fulfill({ status: 200, json: { id: e.sugestao?.id, estado: 'PARADO' } })
  })
  await page.route('**/api/estudio/trabalhos/*', (route) => {
    if (route.request().method() !== 'DELETE') return route.fallback()
    e.excluidos.push(route.request().url().split('/').at(-1) ?? '')
    e.sugestao = null
    return route.fulfill({ status: 204 })
  })
  return e
}
