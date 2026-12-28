import { expect, test, type Page } from '@playwright/test'

const TITULAR = {
  id: '1',
  nome: 'Ana',
  email: 'ana@studio.com',
  papel: 'TITULAR',
  escritorio: 'Studio Teste',
}
const EQUIPE = { ...TITULAR, id: '2', nome: 'Bia', papel: 'EQUIPE' }

type Cot = {
  id: string
  titulo: string
  descricao: string | null
  solicitante: { nome: string; email: string | null; telefone: string | null }
  areaM2: number | null
  inicioDesejado: string | null
  contatoPreferido: string | null
  canal: string
  idExterno: string | null
  situacao: string
  prazoOrcamento: string | null
  criadoEm: string
  enviadoEm: string | null
  aceitoEm: string | null
  projetoId: string | null
}

function cot(id: string, nome: string, situacao: string, extra: Partial<Cot> = {}): Cot {
  return {
    id,
    titulo: `Reforma ${nome}`,
    descricao: null,
    solicitante: { nome, email: null, telefone: null },
    areaM2: 100,
    inicioDesejado: null,
    contatoPreferido: null,
    canal: 'WHATSAPP',
    idExterno: null,
    situacao,
    prazoOrcamento: null,
    criadoEm: new Date().toISOString(),
    enviadoEm: null,
    aceitoEm: null,
    projetoId: null,
    ...extra,
  }
}

type Estado = {
  lista: Cot[]
  avisos: unknown[]
  usuario: typeof TITULAR
  chamadas: string[]
  proximo: number | null // status forçado na próxima ação
  consultas: number
  consultasAvisos: number
}

async function servidor(page: Page, lista: Cot[] = [], usuario = TITULAR): Promise<Estado> {
  const e: Estado = {
    lista,
    avisos: [],
    usuario,
    chamadas: [],
    proximo: null,
    consultas: 0,
    consultasAvisos: 0,
  }
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: e.usuario }))
  await page.route('**/api/avisos', (route) => {
    e.consultasAvisos++
    return route.fulfill({ status: 200, json: e.avisos })
  })
  await page.route('**/api/tarefas', (route) => route.fulfill({ status: 200, json: [] }))
  await page.route('**/api/contas', (route) => route.fulfill({ status: 200, json: [] }))
  await page.route('**/api/projetos', (route) => route.fulfill({ status: 200, json: [] }))
  await page.route('**/api/projetos/p9', (route) =>
    route.fulfill({
      status: 200,
      json: {
        id: 'p9',
        nome: 'Reforma Lia',
        prazo: '2099-01-01',
        areaM2: 100,
        etapa: 'BRIEFING',
        cliente: { id: 'c', nome: 'Lia', email: null, telefone: null },
      },
    }),
  )
  await page.route('**/api/clientes', (route) => route.fulfill({ status: 200, json: [] }))
  await page.route('**/api/cotacoes', async (route) => {
    if (route.request().method() === 'GET') {
      e.consultas++
      return route.fulfill({ status: 200, json: e.lista })
    }
    const corpo = route.request().postDataJSON()
    e.chamadas.push(`POST criar ${JSON.stringify(corpo)}`)
    if (!corpo.solicitante.nome.trim())
      return route.fulfill({
        status: 400,
        json: {
          erro: 'invalido',
          campos: {
            solicitanteNome: 'Informe o nome de quem pediu (até 120 caracteres)',
            canal: 'Escolha o canal do pedido',
          },
        },
      })
    if (corpo.idExterno === 'dup') return route.fulfill({ status: 409, json: { erro: 'pedido_duplicado' } })
    const nova = cot('novo1', corpo.solicitante.nome, 'NOVO', {
      titulo: corpo.titulo,
      canal: corpo.canal,
      areaM2: corpo.areaM2 ?? null,
    })
    e.lista.unshift(nova)
    return route.fulfill({ status: 201, json: nova })
  })
  await page.route(/\/api\/cotacoes\/[^/]+\/(prazo|enviado|recusar|aceitar)$/, async (route) => {
    const partes = route.request().url().split('/')
    const acao = partes.pop()!
    const id = partes.pop()!
    const c = e.lista.find((x) => x.id === id)!
    const corpo = route.request().postDataJSON()
    e.chamadas.push(`${acao} ${JSON.stringify(corpo)}`)
    if (e.proximo) {
      const s = e.proximo
      e.proximo = null
      return route.fulfill({
        status: s,
        json: { erro: 'situacao_invalida' },
      })
    }
    if (acao === 'prazo') {
      if (!corpo.dia)
        return route.fulfill({
          status: 400,
          json: {
            erro: 'invalido',
            campos: { dia: 'Informe um dia de hoje em diante' },
          },
        })
      c.situacao = 'A_ENVIAR'
      c.prazoOrcamento = corpo.dia
    } else if (acao === 'enviado') {
      c.situacao = 'AGUARDANDO'
      c.enviadoEm = new Date().toISOString()
    } else if (acao === 'recusar') c.situacao = 'RECUSADO'
    else {
      if (!corpo.prazo)
        return route.fulfill({
          status: 400,
          json: { erro: 'invalido', campos: { prazo: 'Informe o prazo' } },
        })
      c.situacao = 'ACEITO'
      c.aceitoEm = new Date().toISOString()
      c.projetoId = 'p9'
      return route.fulfill({
        status: 201,
        json: { cotacao: c, projeto: { id: 'p9' } },
      })
    }
    return route.fulfill({ status: 200, json: c })
  })
  return e
}

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 800 }],
  ['celular', { width: 390, height: 800 }],
] as const) {
  test.describe(`Cotações no ${nome}`, () => {
    test.use({ viewport })

    test('vazio mostra Nenhum pedido ainda', async ({ page }) => {
      await servidor(page)
      await page.goto('/cotacoes')
      await expect(page.getByRole('heading', { name: 'Cotações e orçamentos' })).toBeVisible()
      await expect(page.getByText('Nenhum pedido ainda')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    })

    test('grupos com contagem e detalhe sem rolagem horizontal', async ({ page }) => {
      await servidor(page, [
        cot('a', 'Marina', 'NOVO', { descricao: 'Quero integrar a cozinha' }),
        cot('b', 'Otavio', 'NOVO'),
        cot('c', 'Lia', 'A_ENVIAR', { prazoOrcamento: '2099-01-10' }),
        cot('d', 'Grupo', 'AGUARDANDO', {
          enviadoEm: new Date().toISOString(),
        }),
        cot('e', 'Bianca', 'ACEITO', {
          aceitoEm: new Date().toISOString(),
          projetoId: 'p9',
        }),
        cot('f', 'Recusada', 'RECUSADO'),
      ])
      await page.goto('/cotacoes/a')
      await expect(page.getByRole('region', { name: 'Pedidos novos' }).getByText('2', { exact: true })).toBeVisible()
      await expect(page.getByRole('region', { name: 'Orçamento a enviar' })).toContainText('Enviar até 10 jan 2099')
      await expect(page.getByRole('region', { name: 'Aguardando o cliente' })).toContainText('Sem resposta desde hoje')
      await expect(page.getByRole('region', { name: 'Detalhe do pedido' })).toContainText('Quero integrar a cozinha')
      await expect(page.getByText('Recusada', { exact: true })).toHaveCount(0)
      await page.getByRole('button', { name: 'Recusados' }).click()
      await expect(page.getByText('Recusada', { exact: true })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    })

    test('Novo pedido: só o nome, com título e canal padrão, e a tela não tem outro botão Novo', async ({ page }) => {
      const e = await servidor(page)
      await page.goto('/cotacoes')
      await expect(page.getByRole('button', { name: 'Novo', exact: true })).toHaveCount(1)
      await page.getByRole('button', { name: 'Novo', exact: true }).click()
      const janela = page.getByRole('dialog', { name: 'Novo' })
      await expect(janela.getByLabel('O que é')).toHaveValue('PEDIDO')
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(janela.getByText('Informe o nome de quem pediu')).toBeVisible()
      expect(e.chamadas.filter((c) => c.startsWith('POST'))).toHaveLength(0)
      await janela.getByLabel('Nome de quem pediu').fill('Marina')
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(page).toHaveURL(/\/cotacoes\/novo1$/)
      await expect(page.getByRole('region', { name: 'Pedidos novos' })).toContainText('Marina')
      expect(e.chamadas.at(-1)).toBe(
        'POST criar {"solicitante":{"nome":"Marina"},"titulo":"Pedido registrado à mão","descricao":"Complete os dados do pedido quando falar com a pessoa.","canal":"OUTRO"}',
      )
    })

    test('prazo, enviado e aceite abrem o projeto', async ({ page }) => {
      const e = await servidor(page, [cot('a', 'Lia', 'NOVO', { areaM2: null })])
      await page.goto('/cotacoes/a')
      await page.getByRole('button', { name: 'Definir prazo' }).click()
      await expect(page.getByText('Informe um dia de hoje em diante')).toBeVisible()
      await page.getByLabel('Enviar orçamento até').fill('2099-01-10')
      await page.getByRole('button', { name: 'Definir prazo' }).click()
      await expect(page.getByRole('region', { name: 'Orçamento a enviar' })).toContainText('Lia')
      await expect(page.getByRole('region', { name: 'Detalhe do pedido' })).toContainText('Enviar até 10 jan 2099')
      await page.getByRole('button', { name: 'Orçamento enviado' }).click()
      await expect(page.getByRole('region', { name: 'Aguardando o cliente' })).toContainText('Lia')
      await page.getByRole('button', { name: 'Aceitar' }).click()
      await page.getByRole('button', { name: 'Confirmar aceite' }).click()
      await expect(page.getByText('Informe o prazo do projeto')).toBeVisible()
      await expect(page.getByText('Informe a área do projeto')).toBeVisible()
      await page.getByLabel('Prazo do projeto').fill('2099-06-01')
      await page.getByLabel('Área do projeto (m²)').fill('80')
      await page.getByRole('button', { name: 'Confirmar aceite' }).click()
      await expect(page).toHaveURL(/\/projetos\/p9$/)
      expect(e.chamadas.at(-1)).toContain('"areaM2":80')
    })

    test('recusar pede confirmação', async ({ page }) => {
      await servidor(page, [cot('a', 'Lia', 'NOVO')])
      await page.goto('/cotacoes/a')
      await page.getByRole('button', { name: 'Recusar' }).click()
      await page.getByRole('button', { name: 'Cancelar' }).click()
      await expect(page.getByRole('region', { name: 'Pedidos novos' })).toContainText('Lia')
      await page.getByRole('button', { name: 'Recusar' }).click()
      await page.getByRole('button', { name: 'Confirmar recusa' }).click()
      await expect(page.getByRole('region', { name: 'Detalhe do pedido' })).toContainText('Recusados')
      await expect(page.getByRole('region', { name: 'Pedidos novos' })).not.toContainText('Lia')
    })

    test('409 mostra Este pedido mudou e recarrega', async ({ page }) => {
      const e = await servidor(page, [cot('a', 'Lia', 'A_ENVIAR', { prazoOrcamento: '2099-01-10' })])
      await page.goto('/cotacoes/a')
      await expect(page.getByRole('button', { name: 'Orçamento enviado' })).toBeVisible()
      e.lista[0].situacao = 'AGUARDANDO' // outro acesso já mudou
      e.proximo = 409
      await page.getByRole('button', { name: 'Orçamento enviado' }).click()
      await expect(page.getByRole('alert')).toContainText('Este pedido mudou. Atualize a tela')
      await expect(page.getByRole('region', { name: 'Aguardando o cliente' })).toContainText('Lia')
    })

    test('atualiza sozinho a cada 15 segundos', async ({ page }) => {
      await page.clock.install()
      const e = await servidor(page, [cot('a', 'Lia', 'NOVO')])
      await page.goto('/cotacoes')
      await expect(page.getByRole('region', { name: 'Pedidos novos' })).toContainText('Lia')
      e.lista.unshift(cot('b', 'Registrada em outra aba', 'NOVO'))
      await page.clock.fastForward(16000)
      await expect(page.getByRole('region', { name: 'Pedidos novos' })).toContainText('Registrada em outra aba')
    })

    test('sino mostra contagem, avisos e leva ao pedido', async ({ page }) => {
      const e = await servidor(page, [
        cot('a', 'Lia', 'A_ENVIAR', { prazoOrcamento: '2099-01-10' }),
        cot('b', 'Ze', 'NOVO'),
      ])
      e.avisos = [
        {
          tipo: 'ORCAMENTO_ATRASADO',
          cotacaoId: 'a',
          solicitante: 'Lia',
          dia: '2020-01-01',
          quando: '2020-01-01',
        },
        {
          tipo: 'NOVA_SOLICITACAO',
          cotacaoId: 'b',
          solicitante: 'Ze',
          dia: null,
          quando: new Date().toISOString(),
        },
      ]
      await page.goto('/projetos')
      await expect(page.getByRole('button', { name: 'Avisos, 2 novos' })).toBeVisible()
      await page.getByRole('button', { name: /Avisos/ }).click()
      const painel = page.getByRole('dialog', { name: 'Avisos' })
      await expect(painel).toContainText('Orçamento de Lia atrasado')
      await expect(painel).toContainText('Ze pediu uma cotação')
      await painel.getByRole('link', { name: 'Ver pedido' }).click()
      await expect(page).toHaveURL(/\/cotacoes\/b$/)
      await expect(painel).toHaveCount(0)
    })

    test('lateral sem pendências diz Nada pede decisão agora', async ({ page }) => {
      await servidor(page)
      await page.goto('/projetos')
      await expect(page.getByRole('button', { name: 'Avisos', exact: true })).toBeVisible()
      await page.getByRole('button', { name: 'Avisos' }).click()
      await expect(page.getByText('Nada pede decisão agora')).toBeVisible()
    })

    test('equipe não vê Cotações e não chama avisos', async ({ page }) => {
      const e = await servidor(page, [], EQUIPE)
      await page.goto('/projetos')
      await expect(page.getByRole('button', { name: 'Avisos' })).toBeVisible()
      await expect(page.getByRole('link', { name: 'Cotações' })).toHaveCount(0)
      expect(e.consultasAvisos).toBe(0)
      for (const url of ['/cotacoes', '/cotacoes/a']) {
        await page.goto(url)
        await expect(
          page.getByRole('heading', {
            name: 'Você não tem acesso a esta área',
          }),
        ).toBeVisible()
      }
    })
  })
}

test.describe('aceite perto da meia-noite UTC', () => {
  test.use({ viewport: { width: 1280, height: 800 }, timezoneId: 'America/Sao_Paulo' })

  test('Aceito em usa o dia local', async ({ page }) => {
    await servidor(page, [cot('a', 'Bia', 'ACEITO', { aceitoEm: '2026-12-29T01:30:00Z', projetoId: 'p9' })])
    await page.goto('/cotacoes/a')
    await expect(page.getByRole('region', { name: 'Aceitos' })).toContainText('Aceito em 28 dez 2026')
    await expect(page.getByRole('region', { name: 'Detalhe do pedido' })).toContainText('Aceito em 28 dez 2026')
  })
})
