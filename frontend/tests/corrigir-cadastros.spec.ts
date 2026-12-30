import { expect, test, type Page } from '@playwright/test'
import { etapaAnterior } from '../src/paginas/etapas'

const TITULAR = { id: '1', nome: 'Ana', email: 'ana@studio.com', papel: 'TITULAR', escritorio: 'Studio Teste' }
const MARIA = { id: 'c1', nome: 'Maria Souza', email: 'maria@x.com', telefone: '11 99999-0000', arquivadoEm: null }

function projeto(extra: Record<string, unknown> = {}) {
  return {
    id: 'p1',
    nome: 'Casa Jatobá',
    prazo: '2099-01-29',
    areaM2: 79,
    etapa: 'EXECUTIVO',
    cliente: MARIA,
    tipo: 'Residência',
    local: 'Terreno em aclive',
    marcoRotulo: 'Entrega',
    arquivadoEm: null,
    planta: null,
    ...extra,
  }
}

type Chamada = { metodo: string; url: string; corpo: unknown }

async function preparar(page: Page, p: Record<string, unknown> = {}) {
  const chamadas: Chamada[] = []
  const estado = { projeto: projeto(p) }
  page.on('request', (r) => {
    const url = new URL(r.url())
    if (url.pathname.startsWith('/api/') && r.method() !== 'GET')
      chamadas.push({ metodo: r.method(), url: url.pathname + url.search, corpo: r.postDataJSON() })
  })
  await page.route('**/api/**', (route) => {
    const r = route.request()
    const url = new URL(r.url())
    const caminho = url.pathname + url.search
    if (caminho === '/api/sessao') return route.fulfill({ status: 200, json: TITULAR })
    if (caminho === '/api/projetos/p1' && r.method() === 'GET') return route.fulfill({ json: estado.projeto })
    if (caminho === '/api/projetos') return route.fulfill({ json: [] })
    if (caminho === '/api/clientes') return route.fulfill({ json: [] })
    if (caminho === '/api/projetos?arquivados=true') return route.fulfill({ json: [] })
    return route.fulfill({ status: 200, json: [] })
  })
  return { chamadas, estado }
}

test('etapaAnterior volta uma etapa e para no Briefing', () => {
  expect(etapaAnterior('EXECUTIVO')).toBe('ANTEPROJETO')
  expect(etapaAnterior('ESTUDO_PRELIMINAR')).toBe('BRIEFING')
  expect(etapaAnterior('BRIEFING')).toBeNull()
})

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 800 }],
  ['celular', { width: 390, height: 800 }],
] as const) {
  test.describe(`corrigir cadastros no ${nome}`, () => {
    test.use({ viewport })

    async function semRolagem(page: Page) {
      const [rolagem, largura] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
      expect(rolagem).toBeLessThanOrEqual(largura)
    }

    test('US4: voltar etapa pede confirmação, cancelar não chama e confirmar anda uma etapa', async ({ page }) => {
      const { chamadas } = await preparar(page)
      await page.route('**/api/projetos/p1/voltar', (route) =>
        route.fulfill({ json: projeto({ etapa: 'ANTEPROJETO' }) }),
      )
      await page.goto('/projetos/p1')
      await semRolagem(page)
      await page.getByRole('button', { name: 'Voltar para Anteprojeto' }).click()
      const janela = page.getByRole('dialog', { name: 'Voltar etapa' })
      await expect(janela).toContainText('Voltar de Executivo para Anteprojeto. Arquivos, trabalhos dos agentes, tarefas e contas ficam como estão.')
      await janela.getByRole('button', { name: 'Cancelar' }).click()
      await expect(janela).toHaveCount(0)
      expect(chamadas).toEqual([])
      await page.getByRole('button', { name: 'Voltar para Anteprojeto' }).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Voltar etapa' }).click()
      await expect(page.getByRole('button', { name: 'Voltar para Estudo preliminar' })).toBeVisible()
      expect(chamadas).toEqual([{ metodo: 'POST', url: '/api/projetos/p1/voltar', corpo: { etapaAtual: 'EXECUTIVO' } }])
    })

    test('US4: etapa desatualizada recarrega e avisa', async ({ page }) => {
      const { estado } = await preparar(page)
      await page.route('**/api/projetos/p1/voltar', (route) => {
        estado.projeto = projeto({ etapa: 'ANTEPROJETO' })
        return route.fulfill({ status: 409, json: { erro: 'etapa_desatualizada' } })
      })
      await page.goto('/projetos/p1')
      await page.getByRole('button', { name: 'Voltar para Anteprojeto' }).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Voltar etapa' }).click()
      await expect(page.getByText('A etapa mudou. Veja a atual')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Voltar para Estudo preliminar' })).toBeVisible()
    })

    test('US4: no Briefing não há "Voltar para"', async ({ page }) => {
      await preparar(page, { etapa: 'BRIEFING' })
      await page.goto('/projetos/p1')
      await expect(page.getByRole('button', { name: /Voltar para/ })).toHaveCount(0)
    })

    test('US2: arquivar confirma e leva à lista; agente trabalhando é recusado com o motivo', async ({ page }) => {
      const { chamadas } = await preparar(page)
      let recusar = true
      await page.route('**/api/projetos/p1/arquivar', (route) => {
        if (recusar) return route.fulfill({ status: 409, json: { erro: 'agente_trabalhando' } })
        return route.fulfill({ json: projeto({ arquivadoEm: '2026-12-30T10:00:00Z' }) })
      })
      await page.goto('/projetos/p1')
      await page.getByRole('button', { name: 'Arquivar' }).click()
      const janela = page.getByRole('dialog', { name: 'Arquivar projeto' })
      await janela.getByRole('button', { name: 'Arquivar' }).click()
      await expect(janela.getByRole('alert')).toContainText('Este projeto tem um agente trabalhando. Espere ele terminar ou recuse o trabalho')
      recusar = false
      await janela.getByRole('button', { name: 'Arquivar' }).click()
      await expect(page).toHaveURL(/\/projetos$/)
      expect(chamadas.filter((c) => c.url.endsWith('/arquivar'))).toHaveLength(2)
    })

    test('US2: projeto arquivado mostra a faixa e só "Trazer de volta"', async ({ page }) => {
      const { chamadas } = await preparar(page, { arquivadoEm: '2026-12-30T10:00:00Z' })
      await page.route('**/api/projetos/p1/restaurar', (route) => route.fulfill({ json: projeto() }))
      await page.goto('/projetos/p1')
      await expect(page.getByRole('status').filter({ hasText: 'Projeto arquivado em 30 dez 2026' })).toBeVisible()
      for (const rotulo of ['Editar dados', 'Arquivar', /Avançar para/, /Voltar para/]) {
        await expect(page.getByRole('button', { name: rotulo })).toHaveCount(0)
      }
      await semRolagem(page)
      await page.getByRole('button', { name: 'Trazer de volta' }).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Trazer de volta' }).click()
      await expect(page.getByRole('button', { name: 'Arquivar' })).toBeVisible()
      await expect(page.getByText('Projeto arquivado em')).toHaveCount(0)
      expect(chamadas.map((c) => c.url)).toEqual(['/api/projetos/p1/restaurar'])
    })

    test('US3: trazer de volta projeto de cliente arquivado avisa que o cliente volta junto', async ({ page }) => {
      await preparar(page, {
        arquivadoEm: '2026-12-30T10:00:00Z',
        cliente: { ...MARIA, arquivadoEm: '2026-12-29T10:00:00Z' },
      })
      await page.goto('/projetos/p1')
      await page.getByRole('button', { name: 'Trazer de volta' }).click()
      await expect(page.getByRole('dialog')).toContainText('O cliente Maria Souza também volta, porque está arquivado.')
    })

    test('US2: projeto arquivado não oferece criar nada nas abas', async ({ page }) => {
      await preparar(page, { arquivadoEm: '2026-12-30T10:00:00Z' })
      await page.route('**/api/tarefas', (route) => route.fulfill({ json: [] }))
      await page.goto('/projetos/p1')
      await expect(page.getByRole('button', { name: 'Nova tarefa' })).toHaveCount(0)
      await page.getByRole('tab', { name: 'Arquivos' }).click()
      await expect(page.getByRole('button', { name: 'Enviar arquivo' })).toHaveCount(0)
      await page.getByRole('tab', { name: 'Agentes' }).click()
      await expect(page.getByRole('heading', { name: 'Trabalhos dos agentes' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Pedir trabalho' })).toHaveCount(0)
    })

    test('US1: editar dados grava o cliente e depois o projeto com o nome novo', async ({ page }) => {
      const { chamadas, estado } = await preparar(page)
      await page.route('**/api/clientes/c1', (route) => {
        estado.projeto = projeto({ cliente: { ...MARIA, nome: 'Maria S. Lima' } })
        return route.fulfill({ json: { ...MARIA, nome: 'Maria S. Lima' } })
      })
      await page.route('**/api/projetos/p1', (route) => {
        if (route.request().method() !== 'PUT') return route.fallback()
        estado.projeto = { ...estado.projeto, nome: 'Casa Nova' }
        return route.fulfill({ json: estado.projeto })
      })
      await page.goto('/projetos/p1')
      await page.getByRole('button', { name: 'Editar dados' }).click()
      await page.getByLabel('Nome do projeto').fill('Casa Nova')
      await page.getByLabel('Nome do cliente').fill('Maria S. Lima')
      await page.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByRole('heading', { name: 'Casa Nova' })).toBeVisible()
      await expect(page.getByText('Maria S. Lima')).toBeVisible()
      expect(chamadas.map((c) => `${c.metodo} ${c.url}`)).toEqual(['PUT /api/clientes/c1', 'PUT /api/projetos/p1'])
      expect(chamadas[0].corpo).toEqual({ nome: 'Maria S. Lima', email: 'maria@x.com', telefone: '11 99999-0000' })
    })

    test('US1: erro no cliente aparece no campo e nada do projeto é gravado', async ({ page }) => {
      const { chamadas } = await preparar(page)
      await page.route('**/api/clientes/c1', (route) =>
        route.fulfill({ status: 400, json: { erro: 'invalido', campos: { email: 'Informe um e-mail válido' } } }),
      )
      await page.goto('/projetos/p1')
      await page.getByRole('button', { name: 'Editar dados' }).click()
      await page.getByLabel('Nome do projeto').fill('Casa Nova')
      await page.getByLabel('E-mail do cliente').fill('errado')
      await page.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByText('Informe um e-mail válido')).toBeVisible()
      await expect(page.getByLabel('Nome do projeto')).toHaveValue('Casa Nova')
      expect(chamadas.map((c) => c.url)).toEqual(['/api/clientes/c1'])
    })

    test('US2: Projetos tem "Arquivados" e "Clientes"', async ({ page }) => {
      await preparar(page)
      await page.route('**/api/projetos?arquivados=true', (route) =>
        route.fulfill({ json: [projeto({ arquivadoEm: '2026-12-30T10:00:00Z' })] }),
      )
      await page.goto('/projetos')
      await expect(page.getByRole('link', { name: 'Clientes' })).toHaveAttribute('href', '/clientes')
      await page.getByRole('button', { name: 'Arquivados' }).click()
      await expect(page.getByRole('heading', { name: 'Projetos arquivados' })).toBeVisible()
      await expect(page.getByText('Casa Jatobá')).toBeVisible()
      await semRolagem(page)
      await page.getByRole('button', { name: 'Voltar à lista' }).click()
      await expect(page.getByRole('heading', { name: 'Projetos', exact: true })).toBeVisible()
    })

    test('US2: sem arquivados mostra o vazio', async ({ page }) => {
      await preparar(page)
      await page.goto('/projetos')
      await page.getByRole('button', { name: 'Arquivados' }).click()
      await expect(page.getByText('Nenhum projeto arquivado.')).toBeVisible()
    })

    test('US3: clientes editam, arquivam com recusa pelo nome e voltam do arquivo', async ({ page }) => {
      const { chamadas } = await preparar(page)
      let ativos = [
        { ...MARIA, projetosAtivos: 2 },
        { id: 'c2', nome: 'João Pedro', email: null, telefone: null, arquivadoEm: null, projetosAtivos: 0 },
      ]
      let arquivados = [{ id: 'c3', nome: 'Ana Velha', email: 'v@x.com', telefone: null, arquivadoEm: '2026-12-01T10:00:00Z', projetosAtivos: 0 }]
      await page.route('**/api/clientes?arquivados=true', (route) => route.fulfill({ json: arquivados }))
      await page.route('**/api/clientes', (route) => {
        if (route.request().method() !== 'GET') return route.fallback()
        return route.fulfill({ json: ativos })
      })
      await page.route('**/api/clientes/c1', (route) => {
        ativos = [{ ...ativos[0], nome: 'Maria Souza Lima' }, ativos[1]]
        return route.fulfill({ json: ativos[0] })
      })
      await page.route('**/api/clientes/c1/arquivar', (route) =>
        route.fulfill({
          status: 409,
          json: { erro: 'cliente_com_projeto_ativo', projetos: [{ id: 'p1', nome: 'Casa Jatobá' }, { id: 'p9', nome: 'Loft' }] },
        }),
      )
      await page.route('**/api/clientes/c2/arquivar', (route) => {
        arquivados = [...arquivados, { ...ativos[1], arquivadoEm: '2026-12-30T10:00:00Z' }]
        ativos = [ativos[0]]
        return route.fulfill({ json: arquivados[1] })
      })
      await page.route('**/api/clientes/c3/restaurar', (route) => {
        arquivados = []
        return route.fulfill({ json: { ...arquivados[0] } })
      })

      await page.goto('/clientes')
      await expect(page.getByText('2 projetos ativos')).toBeVisible()
      await semRolagem(page)
      await page.getByRole('listitem').filter({ hasText: 'Maria Souza' }).getByRole('button', { name: 'Editar' }).click()
      await page.getByLabel('Nome do cliente').fill('Maria Souza Lima')
      await page.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByText('Maria Souza Lima')).toBeVisible()
      expect(chamadas[0]).toEqual({ metodo: 'PUT', url: '/api/clientes/c1', corpo: { nome: 'Maria Souza Lima', email: 'maria@x.com', telefone: '11 99999-0000' } })

      await page.getByRole('listitem').filter({ hasText: 'Maria Souza Lima' }).getByRole('button', { name: 'Arquivar' }).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Arquivar' }).click()
      const alerta = page.getByRole('dialog').getByRole('alert')
      await expect(alerta).toContainText('Este cliente ainda tem os projetos')
      await expect(alerta).toContainText('Casa Jatobá')
      await expect(alerta).toContainText('Loft')
      await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click()

      await page.getByRole('listitem').filter({ hasText: 'João Pedro' }).getByRole('button', { name: 'Arquivar' }).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Arquivar' }).click()
      await expect(page.getByText('João Pedro')).toHaveCount(0)

      await page.getByRole('button', { name: 'Arquivados' }).click()
      await expect(page.getByRole('heading', { name: 'Clientes arquivados' })).toBeVisible()
      await expect(page.getByText('Ana Velha')).toBeVisible()
      await page.getByRole('button', { name: 'Trazer de volta' }).first().click()
    })

    test('US3: sem clientes arquivados mostra o vazio', async ({ page }) => {
      await preparar(page)
      await page.goto('/clientes')
      await page.getByRole('button', { name: 'Arquivados' }).click()
      await expect(page.getByText('Nenhum cliente arquivado.')).toBeVisible()
    })
  })
}
