import { expect, test } from '@playwright/test'
import { EQUIPE, preparar, sugestao } from './sugestao-mock'

for (const [nome, viewport] of [
  ['computador', { width: 1280, height: 800 }],
  ['celular', { width: 390, height: 780 }],
] as const) {
  test.describe(`Roteiros sugeridos no ${nome}`, () => {
    test.use({ viewport })

    test('C1: sem pedido o painel explica e o assunto é opcional', async ({ page }) => {
      const e = await preparar(page)
      await page.goto('/instagram')
      const painel = page.getByRole('region', { name: 'Roteiros sugeridos' })
      await expect(painel.getByText('O agente lê os seus projetos')).toBeVisible()
      await painel.getByRole('button', { name: 'Sugerir roteiros' }).click()
      await expect(page.getByRole('dialog')).toContainText('Assunto (opcional)')
      await page.getByLabel('Assunto (opcional)').fill('cozinhas pequenas')
      await page.getByRole('button', { name: 'Pedir ideias' }).click()
      await expect(painel.getByText('O agente está pensando.')).toBeVisible()
      await expect(painel.getByText('Lendo os dados do escritório')).toBeVisible()
      await expect(painel.getByText('Assunto: cozinhas pequenas')).toBeVisible()
      expect(e.pedidos).toEqual([{ assunto: 'cozinhas pequenas' }])
      // Com um pedido aberto, o botão fica desligado e diz por quê
      const botao = painel.getByRole('button', { name: 'Sugerir roteiros' })
      await expect(botao).toBeDisabled()
      await expect(painel.getByText('Já há um pedido em andamento.')).toBeVisible()
    })

    test('assunto longo mostra o erro no campo', async ({ page }) => {
      await preparar(page)
      await page.goto('/instagram')
      await page.getByRole('button', { name: 'Sugerir roteiros' }).click()
      await page.getByLabel('Assunto (opcional)').fill('a'.repeat(301))
      await page.getByRole('button', { name: 'Pedir ideias' }).click()
      await expect(page.getByRole('alert')).toHaveText('Escreva até 300 caracteres')
    })

    test('programa desligado: o painel diz que o pedido espera', async ({ page }) => {
      await preparar(page, { sugestao: sugestao('ANDANDO', { ligado: false }) })
      await page.goto('/instagram')
      await expect(page.getByText('O programa do Estúdio não está ligado neste computador. O pedido espera.')).toBeVisible()
    })

    test('C2: três ideias abrem, escolher e aprovar cria roteiros do agente', async ({ page }) => {
      const e = await preparar(page, { sugestao: sugestao('PRONTO') })
      await page.goto('/instagram')
      const painel = page.getByRole('region', { name: 'Roteiros sugeridos' })
      await expect(painel.locator('.ig-ideia')).toHaveCount(3)
      await expect(painel.getByRole('button', { name: 'Aprovar escolhidas' })).toBeDisabled()
      await painel.getByRole('button', { name: 'Ver Home office dentro de 60 m²' }).click()
      await expect(painel.getByText('Por que esta ideia')).toBeVisible()
      await expect(painel.getByText('A cama sobe e a bancada de trabalho se revela.')).toBeVisible()
      await painel.getByRole('checkbox', { name: 'Escolher Home office dentro de 60 m²' }).check()
      await painel.getByRole('checkbox', { name: 'Escolher Bastidor da visita de obra' }).check()
      await painel.getByRole('button', { name: 'Aprovar escolhidas' }).click()
      expect(e.aprovados).toEqual([[1, 3]])
      await expect(painel.getByText('Três ideias esperando você.')).toHaveCount(0)
      const roteiros = page.getByRole('region', { name: 'Roteiros', exact: true })
      await expect(roteiros.getByText('Home office dentro de 60 m²')).toBeVisible()
      await expect(roteiros.getByText('Sugestão do agente')).toHaveCount(2)
      await roteiros.getByRole('button', { name: 'Ver Home office dentro de 60 m²' }).click()
      await expect(roteiros.getByRole('button', { name: 'Criar tarefa de gravação' })).toBeVisible()
    })

    test('C3: devolver com comentário manda o agente refazer', async ({ page }) => {
      const e = await preparar(page, { sugestao: sugestao('PRONTO') })
      await page.goto('/instagram')
      await page.getByRole('button', { name: 'Devolver com comentário' }).click()
      await page.getByLabel('O que o agente deve mudar').fill('Menos técnico')
      await page.getByRole('button', { name: 'Devolver', exact: true }).click()
      expect(e.devolvidos).toEqual(['Menos técnico'])
      await expect(page.getByText('O agente está refazendo com o seu comentário.')).toBeVisible()
    })

    test('pedido que falhou mostra o erro e libera pedir de novo', async ({ page }) => {
      const e = await preparar(page, { sugestao: sugestao('FALHOU', { erro: 'Claude desconectado' }) })
      await page.goto('/instagram')
      const painel = page.getByRole('region', { name: 'Roteiros sugeridos' })
      await expect(painel.getByRole('alert')).toHaveText('Claude desconectado')
      await painel.getByRole('button', { name: 'Pedir de novo' }).click()
      await page.getByRole('button', { name: 'Pedir ideias' }).click()
      await expect(painel.getByText('O agente está pensando.')).toBeVisible()
      expect(e.pedidos).toHaveLength(1)
    })

    test('parar o pedido que está andando, pedir de novo e excluir', async ({ page }) => {
      const e = await preparar(page, { sugestao: sugestao('ANDANDO') })
      await page.goto('/instagram')
      const painel = page.getByRole('region', { name: 'Roteiros sugeridos' })
      await expect(painel.getByRole('button', { name: /Parar e excluir/ })).toHaveCount(0)
      await painel.getByRole('button', { name: /^Parar:/ }).click()
      await expect(painel.getByText('Você parou este pedido.')).toBeVisible()
      expect(e.parados).toEqual(['s1'])
      await expect(painel.getByRole('button', { name: 'Pedir de novo' })).toBeEnabled()
      await painel.getByRole('button', { name: /^Excluir:/ }).click()
      const janela = page.getByRole('dialog')
      await expect(janela).toContainText('Não dá para desfazer.')
      await expect(janela.getByRole('button', { name: 'Cancelar' })).toBeFocused()
      await janela.getByRole('button', { name: 'Cancelar' }).click()
      expect(e.excluidos).toEqual([])
      await painel.getByRole('button', { name: /^Excluir:/ }).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Excluir', exact: true }).click()
      expect(e.excluidos).toEqual(['s1'])
      await expect(painel.getByText('O agente lê os seus projetos')).toBeVisible()
      await expect(painel.getByRole('button', { name: 'Sugerir roteiros' })).toBeEnabled()
    })

    test('sugestão esperando conferência pode ser excluída', async ({ page }) => {
      const e = await preparar(page, { sugestao: sugestao('PRONTO') })
      await page.goto('/instagram')
      const painel = page.getByRole('region', { name: 'Roteiros sugeridos' })
      await painel.getByRole('button', { name: /^Excluir:/ }).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Excluir', exact: true }).click()
      expect(e.excluidos).toEqual(['s1'])
      await expect(painel.locator('.ig-ideia')).toHaveCount(0)
    })

    test('C4: a equipe vê só o aviso no Estúdio, sem conteúdo', async ({ page }) => {
      await preparar(page, { usuario: EQUIPE })
      const trabalho = { id: 't1', agente: 'instagram', titulo: 'Sugestão de roteiros para o Instagram', estado: 'PRONTO', passo: null, erro: null, temResultado: false, projeto: null }
      await page.route('**/api/estudio', (route) => route.fulfill({ status: 200, json: { trabalhos: [trabalho], sugestoes: {}, ligado: true } }))
      await page.route('**/api/estudio/trabalhos/t1', (route) =>
        route.fulfill({ status: 200, json: { ...trabalho, rodada: 1, comentario: null, resultado: null, decisoes: {}, escolha: null } }),
      )
      await page.goto('/estudio')
      await expect(page.getByText('Agente de Instagram · Escritório')).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Agentes', exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: /Pedir trabalho: .*Instagram/ })).toHaveCount(0)
      await page.goto('/estudio/t1')
      await expect(page.getByText('Este trabalho é conferido pela titular, na tela Instagram.')).toBeVisible()
      await expect(page.getByRole('link', { name: 'Instagram' })).toHaveCount(0)
    })

    test('titular abrindo o trabalho no Estúdio vai para a tela Instagram', async ({ page }) => {
      await preparar(page)
      const trabalho = { id: 't1', agente: 'instagram', titulo: 'Sugerir roteiros para o Instagram', estado: 'PRONTO', passo: null, erro: null, temResultado: true, projeto: null }
      await page.route('**/api/estudio', (route) => route.fulfill({ status: 200, json: { trabalhos: [trabalho], sugestoes: {}, ligado: true } }))
      await page.route('**/api/estudio/trabalhos/t1', (route) =>
        route.fulfill({ status: 200, json: { ...trabalho, rodada: 1, comentario: null, resultado: { resumo: 'x' }, decisoes: {}, escolha: null } }),
      )
      await page.goto('/estudio/t1')
      await expect(page.getByRole('link', { name: 'Instagram' }).last()).toBeVisible()
      await expect(page.getByText('Este trabalho é conferido na tela')).toBeVisible()
    })
  })
}
