import { expect, test } from '@playwright/test'
import {
  alturaBarra,
  dataCurta,
  lerNumero,
  linhaPublicacao,
  maiorValor,
  rotuloFormato,
  rotuloSemana,
  textoDiferenca,
  type SemanaIg,
  type SugestaoIg,
  type IdeiaIg,
  textoDoPedido,
  botaoDePedir,
  marcadasValidas,
} from '../src/paginas/dadosInstagram'

test('rótulo da semana, no mesmo mês e virando o mês', () => {
  expect(rotuloSemana('2026-12-14', '2026-12-20')).toBe('14 a 20 dez')
  expect(rotuloSemana('2026-12-28', '2027-01-03')).toBe('28 dez a 3 jan')
})

test('altura da barra é proporcional à maior; sem número, vazia', () => {
  expect(alturaBarra(50, 100)).toBe(50)
  expect(alturaBarra(100, 100)).toBe(100)
  expect(alturaBarra(null, 100)).toBe(0)
  expect(alturaBarra(0, 0)).toBe(0)
  const s = (v: number | null): SemanaIg => ({
    inicio: '', fim: '', visualizacoes: v, seguidores: null, interacoes: null, visitasPerfil: null,
  })
  expect(maiorValor([s(null), s(30), s(80), s(null)])).toBe(80)
  expect(maiorValor([s(null)])).toBe(0)
})

test('texto da diferença de seguidores', () => {
  expect(textoDiferenca(120)).toBe('120 a mais')
  expect(textoDiferenca(-1200)).toBe('1.200 a menos')
  expect(textoDiferenca(0)).toBe('igual à semana anterior')
  expect(textoDiferenca(null)).toBe('')
})

test('rótulos de formato e de data', () => {
  expect(rotuloFormato('VIDEO')).toBe('Vídeo')
  expect(rotuloFormato('CARROSSEL')).toBe('Carrossel')
  expect(rotuloFormato('FOTO')).toBe('Foto')
  expect(dataCurta('2027-01-06')).toBe('6 jan')
  expect(linhaPublicacao({ id: '1', titulo: 'x', formato: 'VIDEO', publicadaEm: '2027-01-06', visualizacoes: 1 })).toBe(
    'Vídeo, 6 jan',
  )
})

test('número digitado: vazio é não informado, decimal e negativo são inválidos', () => {
  expect(lerNumero('')).toBeNull()
  expect(lerNumero(' 1200 ')).toBe(1200)
  expect(lerNumero('1.200')).toBe(1200)
  expect(lerNumero('0')).toBe(0)
  expect(lerNumero('-1')).toBe('invalido')
  expect(lerNumero('1,5')).toBe('invalido')
  expect(lerNumero('abc')).toBe('invalido')
  expect(lerNumero('1000000000')).toBe('invalido')
  expect(lerNumero('999999999')).toBe(999999999)
})

const sug = (estado: SugestaoIg['estado'], ligado = true): SugestaoIg => ({
  id: 's', estado, passo: null, erro: null, rodada: 1, assunto: null, ligado, ideias: null,
})

test('texto do pedido por estado e com o programa desligado', () => {
  expect(textoDoPedido(sug('FALHOU'))).toBe('O agente não conseguiu terminar.')
  expect(textoDoPedido(sug('PRONTO'))).toBe('Três ideias esperando você.')
  expect(textoDoPedido(sug('ANDANDO'))).toBe('O agente está pensando.')
  expect(textoDoPedido(sug('DEVOLVIDO'))).toBe('O agente está refazendo com o seu comentário.')
  expect(textoDoPedido(sug('ANDANDO', false))).toBe('O programa do Estúdio não está ligado neste computador. O pedido espera.')
  expect(textoDoPedido(sug('PRONTO', false))).toBe('Três ideias esperando você.')
})

test('botão de pedir: livre, de novo, desligado com motivo', () => {
  expect(botaoDePedir(null)).toEqual({ rotulo: 'Sugerir roteiros', motivo: null })
  expect(botaoDePedir(sug('FALHOU'))).toEqual({ rotulo: 'Pedir de novo', motivo: null })
  expect(botaoDePedir(sug('PRONTO')).motivo).toBe('Aprove ou devolva as ideias abaixo antes de pedir outras.')
  expect(botaoDePedir(sug('ANDANDO', false)).motivo).toBe('Já há um pedido em andamento.')
  expect(botaoDePedir(sug('DEVOLVIDO')).motivo).toBe('Já há um pedido em andamento.')
})

test('marcadas válidas descartam inexistente e duplicado, em ordem', () => {
  const ideia = (n: number): IdeiaIg => ({ n, titulo: 't', formato: 'f', motivo: 'm', cenas: [] })
  const ideias = [ideia(1), ideia(2), ideia(3)]
  expect(marcadasValidas([3, 1, 3, 9, 0], ideias)).toEqual([1, 3])
  expect(marcadasValidas([], ideias)).toEqual([])
  expect(marcadasValidas([1], [])).toEqual([])
})

test('hora de São Paulo a partir do instante em UTC, e os textos da situação', async () => {
  const { dataHoraCurta, textoAtualizado, textoErroDeAtualizacao, textoDoQueFalta, textoDoMotivo } = await import(
    '../src/paginas/dadosInstagram'
  )
  expect(dataHoraCurta('2026-12-30T17:05:00Z')).toBe('30 dez, 14:05')
  expect(dataHoraCurta('2027-01-01T02:30:00Z')).toBe('31 dez, 23:30')
  const base = { situacao: 'CONECTADA' as const, conta: '@a', atualizadaEm: '2026-12-30T17:05:00Z', ultimoErro: null, contas: [] }
  expect(textoAtualizado(base)).toBe('Atualizado em 30 dez, 14:05')
  expect(textoAtualizado({ ...base, atualizadaEm: null })).toBe('Ainda não atualizou')
  expect(textoAtualizado({ ...base, situacao: 'VENCIDA' })).toBe('Conexão vencida. Conecte de novo')
  expect(textoErroDeAtualizacao(base)).toBeNull()
  expect(textoErroDeAtualizacao({ ...base, ultimoErro: 'Não foi possível atualizar agora' })).toBe(
    'Não foi possível atualizar agora. Última atualização boa: 30 dez, 14:05',
  )
  expect(textoDoQueFalta(['META_APP_ID'])[0]).toContain('META_APP_ID')
  expect(textoDoMotivo('sem_conta')).toContain('perfil profissional')
  expect(textoDoMotivo(null)).toBe('Não foi possível conectar. Tente de novo')
})
