import { expect, test, type Page } from '@playwright/test'

const TITULAR = {
  id: '1',
  nome: 'Ana',
  email: 'ana@studio.com',
  papel: 'TITULAR',
  escritorio: 'Studio Teste',
}
const EQUIPE = { ...TITULAR, id: '2', nome: 'Bia', papel: 'EQUIPE' }

// Quarta, 13 jan 2027, 15:00 em São Paulo. O relógio da página fica parado aqui.
const AGORA = '2027-01-13T15:00:00-03:00'
const HA_DUAS_HORAS = '2027-01-13T13:00:00-03:00'
const HA_CINCO_DIAS = '2027-01-08T12:00:00-03:00'

type Valores = { levantamento: number | null; estudo: number | null; anteprojeto: number | null; executivo: number | null }
const SEM_VALORES: Valores = { levantamento: null, estudo: null, anteprojeto: null, executivo: null }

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
  valores: Valores
  totalCentavos: number | null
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
    criadoEm: HA_DUAS_HORAS,
    enviadoEm: null,
    aceitoEm: null,
    projetoId: null,
    valores: { ...SEM_VALORES },
    totalCentavos: null,
    ...extra,
  }
}

function total(v: Valores): number | null {
  const n = Object.values(v).filter((x): x is number => x !== null)
  return n.length === 0 ? null : n.reduce((a, b) => a + b, 0)
}

type Estado = {
  lista: Cot[]
  avisos: unknown[]
  usuario: typeof TITULAR
  chamadas: string[]
  tarefas: unknown[]
  proximo: number | null // status forçado na próxima ação
  zerarNoEnvio: boolean // simula outro acesso que zerou os valores
  consultas: number
  consultasAvisos: number
}

async function servidor(page: Page, lista: Cot[] = [], usuario = TITULAR, relogioFixo = true): Promise<Estado> {
  const e: Estado = {
    lista,
    avisos: [],
    usuario,
    chamadas: [],
    tarefas: [],
    proximo: null,
    zerarNoEnvio: false,
    consultas: 0,
    consultasAvisos: 0,
  }
  if (relogioFixo) await page.clock.setFixedTime(AGORA)
  await page.route('**/api/sessao', (route) => route.fulfill({ status: 200, json: e.usuario }))
  await page.route('**/api/avisos', (route) => {
    e.consultasAvisos++
    return route.fulfill({ status: 200, json: e.avisos })
  })
  await page.route('**/api/tarefas', (route) => {
    if (route.request().method() === 'POST') {
      const corpo = route.request().postDataJSON()
      e.tarefas.push(corpo)
      return route.fulfill({ status: 201, json: { id: 't1', ...corpo, concluida: false, projeto: null } })
    }
    return route.fulfill({ status: 200, json: [] })
  })
  await page.route('**/api/contas', (route) => route.fulfill({ status: 200, json: [] }))
  await page.route('**/api/projetos', (route) => route.fulfill({ status: 200, json: [] }))
  await page.route('**/api/projetos/p9', (route) =>
    route.fulfill({
      status: 200,
      json: {
        id: 'p9',
        nome: 'Reforma Lia',
        prazo: null,
        areaM2: 100,
        etapa: 'BRIEFING',
        cliente: { id: 'c', nome: 'Lia', email: null, telefone: null },
        tipo: null,
        local: null,
        marcoRotulo: 'Entrega',
        planta: null,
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
  await page.route(/\/api\/cotacoes\/[^/]+$/, async (route) => {
    const id = route.request().url().split('/').pop()!
    const c = e.lista.find((x) => x.id === id)
    if (route.request().method() !== 'PUT') return route.fulfill({ status: 200, json: c })
    const corpo = route.request().postDataJSON()
    e.chamadas.push(`editar ${JSON.stringify(corpo)}`)
    if (e.proximo) {
      const s = e.proximo
      e.proximo = null
      return route.fulfill({ status: s, json: { erro: 'situacao_invalida' } })
    }
    if (corpo.titulo === 'x'.repeat(121))
      return route.fulfill({
        status: 400,
        json: { erro: 'invalido', campos: { titulo: 'Informe o título do pedido (até 120 caracteres)' } },
      })
    const { solicitante, ...resto } = corpo
    Object.assign(c!, resto)
    if (solicitante) Object.assign(c!.solicitante, solicitante)
    return route.fulfill({ status: 200, json: c })
  })
  await page.route(/\/api\/cotacoes\/[^/]+\/(prazo|valores|enviado|recusar|aceitar)$/, async (route) => {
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
    } else if (acao === 'valores') {
      c.valores = { ...SEM_VALORES, ...corpo }
      c.totalCentavos = total(c.valores)
    } else if (acao === 'enviado') {
      if (e.zerarNoEnvio || !c.totalCentavos)
        return route.fulfill({
          status: 400,
          json: { erro: 'invalido', campos: { valores: 'Informe ao menos um valor' } },
        })
      c.situacao = 'AGUARDANDO'
      c.enviadoEm = AGORA
    } else if (acao === 'recusar') c.situacao = 'RECUSADO'
    else {
      c.situacao = 'ACEITO'
      c.aceitoEm = AGORA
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

const semRolagem = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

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
      expect(await semRolagem(page)).toBe(true)
    })

    test('C6: grupos com contagem, frases de tempo e detalhe sem rolagem horizontal', async ({ page }) => {
      await servidor(page, [
        cot('a', 'Marina', 'NOVO', { descricao: 'Quero integrar a cozinha' }),
        cot('b', 'Otavio', 'NOVO', { criadoEm: '2027-01-12T10:00:00-03:00' }),
        cot('c', 'Lia', 'A_ENVIAR', { prazoOrcamento: '2027-01-14' }),
        cot('d', 'Grupo', 'AGUARDANDO', { enviadoEm: HA_CINCO_DIAS }),
        cot('e', 'Bianca', 'ACEITO', { aceitoEm: '2027-01-06T12:00:00-03:00', projetoId: 'p9' }),
        cot('f', 'Recusada', 'RECUSADO'),
      ])
      await page.goto('/cotacoes/a')
      await expect(page.getByRole('region', { name: 'Pedidos novos' }).getByText('2', { exact: true })).toBeVisible()
      await expect(page.getByRole('region', { name: 'Pedidos novos' })).toContainText('Chegou há 2 horas')
      await expect(page.getByRole('region', { name: 'Pedidos novos' })).toContainText('Chegou ontem')
      await expect(page.getByRole('region', { name: 'Orçamento a enviar' })).toContainText('Enviar até amanhã')
      await expect(page.getByRole('region', { name: 'Orçamento a enviar' })).toContainText('Reforma Lia, 100 m²')
      await expect(page.getByRole('region', { name: 'Aguardando o cliente' })).toContainText('Sem resposta há 5 dias')
      await expect(page.getByRole('region', { name: 'Aceitos' })).toContainText('Aceito em 6 jan')
      await expect(page.getByRole('region', { name: 'Detalhe do pedido' })).toContainText('Quero integrar a cozinha')
      await expect(page.getByText('Recusada', { exact: true })).toHaveCount(0)
      await page.getByRole('button', { name: 'Recusados' }).click()
      await expect(page.getByText('Recusada', { exact: true })).toBeVisible()
      expect(await semRolagem(page)).toBe(true)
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

    test('C1: prazo sugerido no próximo dia útil, aviso, quatro valores com total ao vivo e envio bloqueado com total zero', async ({
      page,
    }) => {
      await servidor(page, [cot('a', 'Lia', 'NOVO')])
      await page.goto('/cotacoes/a')
      const det = page.getByRole('region', { name: 'Detalhe do pedido' })
      await expect(det.getByLabel('Enviar orçamento até')).toHaveValue('2027-01-14')
      await expect(det).toContainText('Você recebe um aviso um dia antes do prazo.')
      await det.getByLabel('Enviar orçamento até').fill('')
      await det.getByRole('button', { name: 'Definir prazo' }).click()
      await expect(page.getByText('Informe um dia de hoje em diante')).toBeVisible()
      await det.getByLabel('Enviar orçamento até').fill('2027-01-20')
      await det.getByRole('button', { name: 'Definir prazo' }).click()
      await expect(page.getByRole('region', { name: 'Orçamento a enviar' })).toContainText('Lia')
      await expect(det).toContainText('Enviar até 20 jan')
      for (const rotulo of ['Levantamento e briefing', 'Estudo preliminar', 'Anteprojeto', 'Projeto executivo'])
        await expect(det.getByLabel(rotulo)).toBeVisible()
      await expect(det).toContainText('R$ 0,00')
      const enviar = det.getByRole('button', { name: 'Marcar como enviado' })
      await expect(enviar).toBeDisabled()
      await expect(det).toContainText('Informe ao menos um valor')
      await det.getByLabel('Estudo preliminar').fill('1.500')
      await det.getByLabel('Anteprojeto').fill('2.500,50')
      await expect(det.locator('.total-orcamento')).toContainText('R$ 4.000,50')
      await expect(enviar).toBeEnabled()
      await det.getByLabel('Estudo preliminar').fill('')
      await det.getByLabel('Anteprojeto').fill('')
      await expect(det.locator('.total-orcamento')).toContainText('R$ 0,00')
      await expect(enviar).toBeDisabled()
      expect(await semRolagem(page)).toBe(true)
    })

    test('C1: sexta sugere a segunda', async ({ page }) => {
      await page.clock.setFixedTime('2027-01-15T15:00:00-03:00')
      await servidor(page, [cot('a', 'Lia', 'NOVO')], TITULAR, false)
      await page.goto('/cotacoes/a')
      await expect(page.getByLabel('Enviar orçamento até')).toHaveValue('2027-01-18')
    })

    test('C2: valores guardados ao sair do campo, vistos ao reabrir, e enviado mostra o total', async ({ page }) => {
      const e = await servidor(page, [cot('a', 'Lia', 'A_ENVIAR', { prazoOrcamento: '2027-01-20' })])
      await page.goto('/cotacoes/a')
      const det = page.getByRole('region', { name: 'Detalhe do pedido' })
      await det.getByLabel('Levantamento e briefing').fill('2000')
      await det.getByLabel('Estudo preliminar').fill('10.000,00')
      await det.getByLabel('Estudo preliminar').blur()
      await expect(page.getByRole('status').filter({ hasText: 'Salvo' })).toBeVisible()
      expect(e.chamadas.at(-1)).toBe('valores {"levantamento":200000,"estudo":1000000,"anteprojeto":null,"executivo":null}')
      await expect(det.getByLabel('Levantamento e briefing')).toHaveValue('2.000,00')
      await page.reload()
      await expect(det.getByLabel('Estudo preliminar')).toHaveValue('10.000,00')
      await expect(det.getByLabel('Levantamento e briefing')).toHaveValue('2.000,00')
      await det.getByRole('button', { name: 'Marcar como enviado' }).click()
      await expect(page.getByRole('region', { name: 'Aguardando o cliente' })).toContainText('Lia')
      await expect(det).toContainText('Orçamento de R$ 12.000,00 enviado em 13 jan')
      await expect(det).toContainText('Levantamento e briefing')
      await expect(det).toContainText('R$ 10.000,00')
      await expect(det.getByRole('button', { name: 'Cliente aceitou' })).toBeVisible()
    })

    test('clique em enviar logo depois de digitar o último valor não se perde', async ({ page }) => {
      const e = await servidor(page, [cot('a', 'Lia', 'A_ENVIAR', { prazoOrcamento: '2027-01-20' })])
      await page.route('**/api/cotacoes/a/valores', async (route) => {
        await new Promise((r) => setTimeout(r, 400))
        await route.fallback()
      })
      await page.goto('/cotacoes/a')
      const det = page.getByRole('region', { name: 'Detalhe do pedido' })
      await det.getByLabel('Projeto executivo').fill('2000')
      const enviar = det.getByRole('button', { name: 'Marcar como enviado' })
      await enviar.click({ delay: 100 }) // o salvamento do campo ainda corre quando o botão é solto
      await expect(page.getByRole('region', { name: 'Aguardando o cliente' })).toContainText('Lia')
      expect(e.chamadas.filter((c) => c.startsWith('enviado'))).toHaveLength(1)
    })

    test('C2: pedido enviado antes da feature mostra o envio sem valor', async ({ page }) => {
      await servidor(page, [cot('a', 'Lia', 'AGUARDANDO', { enviadoEm: HA_CINCO_DIAS })])
      await page.goto('/cotacoes/a')
      await expect(page.getByRole('region', { name: 'Detalhe do pedido' })).toContainText('Orçamento enviado em 8 jan')
    })

    test('C3: Cliente aceitou cria o projeto sem pedir nada e Ver projetos abre o projeto', async ({ page }) => {
      const e = await servidor(page, [
        cot('a', 'Lia', 'AGUARDANDO', { enviadoEm: HA_CINCO_DIAS, valores: { ...SEM_VALORES, estudo: 500000 }, totalCentavos: 500000 }),
      ])
      await page.goto('/cotacoes/a')
      const det = page.getByRole('region', { name: 'Detalhe do pedido' })
      await det.getByRole('button', { name: 'Cliente aceitou' }).click()
      expect(e.chamadas.at(-1)).toBe('aceitar null')
      await expect(page.getByRole('status').filter({ hasText: 'Projeto criado' })).toBeVisible()
      await expect(page.getByRole('region', { name: 'Aceitos' })).toContainText('Lia')
      await expect(page).toHaveURL(/\/cotacoes\/a$/) // não é levada embora sozinha
      await expect(det).toContainText('Orçamento de R$ 5.000,00 aceito em 13 jan')
      await det.getByRole('link', { name: 'Ver projetos' }).click()
      await expect(page).toHaveURL(/\/projetos\/p9$/)
    })

    test('C3: pedido aceito mostra Aceito em, o valor e Ver projetos', async ({ page }) => {
      await servidor(page, [
        cot('a', 'Bia', 'ACEITO', { aceitoEm: '2027-01-06T12:00:00-03:00', projetoId: 'p9', totalCentavos: 120000 }),
      ])
      await page.goto('/cotacoes/a')
      const det = page.getByRole('region', { name: 'Detalhe do pedido' })
      await expect(det).toContainText('Orçamento de R$ 1.200,00 aceito em 6 jan')
      await expect(det.getByRole('link', { name: 'Ver projetos' })).toHaveAttribute('href', '/projetos/p9')
    })

    test('C4: Lembrar de retomar contato cria a tarefa de amanhã uma única vez', async ({ page }) => {
      const e = await servidor(page, [cot('a', 'Lia', 'AGUARDANDO', { enviadoEm: HA_CINCO_DIAS })])
      await page.goto('/cotacoes/a')
      const det = page.getByRole('region', { name: 'Detalhe do pedido' })
      await det.getByRole('button', { name: 'Lembrar de retomar contato' }).click()
      await expect(det.getByRole('button', { name: 'Está nas suas tarefas' })).toBeDisabled()
      expect(e.tarefas).toEqual([{ titulo: 'Retomar contato com Lia', dia: '2027-01-14' }])
      await det.getByRole('button', { name: 'Está nas suas tarefas' }).click({ force: true })
      expect(e.tarefas).toHaveLength(1)
    })

    test('C5: pedido registrado à mão mostra A definir e Editar salva os dados', async ({ page }) => {
      const e = await servidor(page, [
        cot('a', 'Marina', 'NOVO', {
          titulo: 'Pedido registrado à mão',
          descricao: 'Complete os dados do pedido quando falar com a pessoa.',
          areaM2: null,
        }),
      ])
      await page.goto('/cotacoes/a')
      const det = page.getByRole('region', { name: 'Detalhe do pedido' })
      await expect(det.getByText('A definir', { exact: true })).toHaveCount(4) // mensagem, área, início, contato
      await expect(det).toContainText('A definir · chegou hoje')
      await expect(det).not.toContainText('Complete os dados do pedido')
      await det.getByRole('button', { name: 'Editar' }).click()
      const janela = page.getByRole('dialog', { name: 'Editar pedido' })
      await expect(janela.getByLabel('Assunto')).toHaveValue('')
      await janela.getByLabel('Assunto').fill('Reforma de cobertura')
      await janela.getByLabel('Mensagem').fill('Integrar a cozinha')
      await janela.getByLabel('Área (m²)').fill('140,5')
      await janela.getByLabel('Início desejado').fill('Abril')
      await janela.getByLabel('Canal').selectOption('EMAIL')
      await janela.getByLabel('E-mail').fill('m@x.com')
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(page.getByRole('status').filter({ hasText: 'Salvo' })).toBeVisible()
      expect(e.chamadas.at(-1)).toBe(
        'editar {"titulo":"Reforma de cobertura","descricao":"Integrar a cozinha","areaM2":140.5,"inicioDesejado":"Abril","canal":"EMAIL","solicitante":{"email":"m@x.com"}}',
      )
      await expect(det).toContainText('Reforma de cobertura, 140,5 m²')
      await expect(det).toContainText('Integrar a cozinha')
      await expect(det.getByText('A definir', { exact: true })).toHaveCount(1) // só o contato preferido
      await expect(page.getByRole('region', { name: 'Pedidos novos' })).toContainText('Reforma de cobertura')
    })

    test('C7: Editar com erro 400, 409 e 404 mostra a mensagem na janela', async ({ page }) => {
      const e = await servidor(page, [cot('a', 'Lia', 'AGUARDANDO', { enviadoEm: HA_CINCO_DIAS })])
      await page.goto('/cotacoes/a')
      await page.getByRole('button', { name: 'Editar' }).click()
      const janela = page.getByRole('dialog', { name: 'Editar pedido' })
      await janela.getByLabel('Assunto').fill('x'.repeat(121))
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(janela).toContainText('Informe o título do pedido')
      await janela.getByLabel('Assunto').fill('Novo assunto')
      e.proximo = 409
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(janela.getByRole('alert')).toContainText('Este pedido mudou. Atualize a tela')
      e.proximo = 404
      await janela.getByRole('button', { name: 'Salvar' }).click()
      await expect(janela.getByRole('alert')).toContainText('Pedido não encontrado')
      await janela.getByRole('button', { name: 'Cancelar' }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
    })

    test('Editar não aparece em pedido aceito', async ({ page }) => {
      await servidor(page, [cot('a', 'Bia', 'ACEITO', { aceitoEm: AGORA, projetoId: 'p9' })])
      await page.goto('/cotacoes/a')
      await expect(page.getByRole('region', { name: 'Detalhe do pedido' })).toContainText('Orçamento aceito em 13 jan')
      await expect(page.getByRole('button', { name: 'Editar' })).toHaveCount(0)
    })

    test('C4: o lembrete continua marcado ao abrir outro pedido e voltar', async ({ page }) => {
      const e = await servidor(page, [
        cot('a', 'Lia', 'AGUARDANDO', { enviadoEm: HA_CINCO_DIAS }),
        cot('b', 'Ze', 'AGUARDANDO', { enviadoEm: HA_CINCO_DIAS }),
      ])
      await page.goto('/cotacoes/a')
      const det = page.getByRole('region', { name: 'Detalhe do pedido' })
      await det.getByRole('button', { name: 'Lembrar de retomar contato' }).click()
      await expect(det.getByRole('button', { name: 'Está nas suas tarefas' })).toBeDisabled()
      await page.getByRole('region', { name: 'Aguardando o cliente' }).getByRole('link', { name: /Ze/ }).click()
      await expect(det.getByRole('button', { name: 'Lembrar de retomar contato' })).toBeEnabled()
      await page.getByRole('region', { name: 'Aguardando o cliente' }).getByRole('link', { name: /Lia/ }).click()
      await expect(det.getByRole('button', { name: 'Está nas suas tarefas' })).toBeDisabled()
      expect(e.tarefas).toHaveLength(1)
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

    test('C7: valor inválido, 400 do servidor, 409 e 404', async ({ page }) => {
      const e = await servidor(page, [cot('a', 'Lia', 'A_ENVIAR', { prazoOrcamento: '2027-01-20' })])
      await page.goto('/cotacoes/a')
      const det = page.getByRole('region', { name: 'Detalhe do pedido' })
      await det.getByLabel('Anteprojeto').fill('abc')
      await det.getByLabel('Anteprojeto').blur()
      await expect(det).toContainText('Informe um valor entre R$ 0,00 e R$ 99.999.999,99')
      expect(e.chamadas.filter((c) => c.startsWith('valores'))).toHaveLength(0)
      await det.getByLabel('Anteprojeto').fill('1,005')
      await det.getByLabel('Anteprojeto').blur()
      await expect(det).toContainText('Informe um valor entre R$ 0,00 e R$ 99.999.999,99')
      await det.getByLabel('Anteprojeto').fill('100.000.000')
      await det.getByLabel('Anteprojeto').blur()
      await expect(det).toContainText('Informe um valor entre R$ 0,00 e R$ 99.999.999,99')
      await det.getByLabel('Anteprojeto').fill('1000')
      e.proximo = 409
      await det.getByLabel('Anteprojeto').blur()
      await expect(page.getByRole('alert')).toContainText('Este pedido mudou. Atualize a tela')
      e.proximo = 404
      await det.getByLabel('Anteprojeto').fill('1001')
      await det.getByLabel('Anteprojeto').blur()
      await expect(page.getByRole('alert')).toContainText('Pedido não encontrado')
    })

    test('C7: servidor recusa o envio com total zero (400) e mostra a frase', async ({ page }) => {
      const e = await servidor(page, [cot('a', 'Lia', 'A_ENVIAR', { prazoOrcamento: '2027-01-20' })])
      await page.goto('/cotacoes/a')
      const det = page.getByRole('region', { name: 'Detalhe do pedido' })
      await det.getByLabel('Anteprojeto').fill('10')
      await det.getByLabel('Anteprojeto').blur()
      await expect(page.getByRole('status').filter({ hasText: 'Salvo' })).toBeVisible()
      e.zerarNoEnvio = true
      await det.getByRole('button', { name: 'Marcar como enviado' }).click()
      await expect(page.getByRole('alert')).toContainText('Informe ao menos um valor')
    })

    test('409 no envio mostra Este pedido mudou e recarrega', async ({ page }) => {
      const e = await servidor(page, [
        cot('a', 'Lia', 'A_ENVIAR', { prazoOrcamento: '2027-01-20', valores: { ...SEM_VALORES, estudo: 100 }, totalCentavos: 100 }),
      ])
      await page.goto('/cotacoes/a')
      await expect(page.getByRole('button', { name: 'Marcar como enviado' })).toBeVisible()
      e.lista[0].situacao = 'AGUARDANDO' // outro acesso já mudou
      e.proximo = 409
      await page.getByRole('button', { name: 'Marcar como enviado' }).click()
      await expect(page.getByRole('alert')).toContainText('Este pedido mudou. Atualize a tela')
      await expect(page.getByRole('region', { name: 'Aguardando o cliente' })).toContainText('Lia')
    })

    test('atualiza sozinho a cada 15 segundos', async ({ page }) => {
      await page.clock.install()
      const e = await servidor(page, [cot('a', 'Lia', 'NOVO')], TITULAR, false)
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

    test('lateral sem pendências diz que nada espera decisão', async ({ page }) => {
      await servidor(page)
      await page.goto('/projetos')
      await expect(page.getByRole('button', { name: 'Avisos', exact: true })).toBeVisible()
      await page.getByRole('button', { name: 'Avisos' }).click()
      await expect(page.getByText(/Nada esperando decisão/)).toBeVisible()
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
    await expect(page.getByRole('region', { name: 'Detalhe do pedido' })).toContainText('Orçamento aceito em 28 dez 2026')
  })
})
