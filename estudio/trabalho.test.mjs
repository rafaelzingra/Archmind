import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { montarPedido, nomeSeguro, passoDoEvento, prepararEntregas, verificar, verificarCena, vincularArquivos } from './trabalho.mjs'

const raiz = new URL('..', import.meta.url)
const ler = (caminho) => readFileSync(new URL(caminho, raiz), 'utf8')

test('nome de arquivo vale no Windows e não se repete', () => {
  const usados = new Set()
  assert.equal(nomeSeguro('Planta: térreo?.pdf', usados), 'Planta_ térreo_.pdf')
  assert.equal(nomeSeguro('planta_ térreo_.PDF', usados), 'planta_ térreo_ (2).PDF')
  assert.equal(nomeSeguro('..', usados), 'arquivo')
  assert.equal(nomeSeguro('con.txt', usados), '_con.txt')
})

test('o pedido traz o comentário e a entrega anterior só na devolução', () => {
  const t = { pedido: 'Estante', projeto: { nome: 'Casa', etapa: 'EXECUTIVO', areaM2: 79, prazo: '2027-01-29' }, rodada: 1 }
  assert.doesNotMatch(montarPedido(t, []), /Entrega anterior/)
  const devolvido = montarPedido({ ...t, rodada: 2, comentario: 'Vão maior', anterior: { resumo: 'Antes' } }, [{ local: 'planta.pdf', numero: 3 }])
  assert.match(devolvido, /planta\.pdf \(versão 3\)/)
  assert.match(devolvido, /Rodada 2[\s\S]*Vão maior[\s\S]*"resumo": "Antes"/)
})

test('as entregas dos outros agentes viram arquivos e entram no pedido', () => {
  const base = { agente: 'arquitetura', agenteNome: 'Agente de arquitetura', pedido: 'Setorizar\na casa', criadoEm: '2026-12-29T10:00Z', decisoes: {} }
  const entregas = prepararEntregas([
    { ...base, estado: 'APROVADO', resultado: { resumo: 'Três setores', desenho: { svg: '<svg/>', legenda: 'esquema' } } },
    { ...base, agente: 'revisao-de-executivos', estado: 'DEVOLVIDO', comentario: 'Ver níveis', decisoes: { 1: 'CORRIGIR' }, resultado: { resumo: 'x', achados: [{ n: 1 }, { n: 2 }] } },
  ])
  assert.deepEqual(entregas[0].arquivos.map((a) => a.nome), ['01-arquitetura.json', '01-arquitetura.svg'])
  assert.equal(entregas[0].arquivos[1].conteudo, '<svg/>')
  assert.deepEqual(JSON.parse(entregas[0].arquivos[0].conteudo).desenho, { arquivo: '01-arquitetura.svg', legenda: 'esquema' })
  assert.deepEqual(JSON.parse(entregas[1].arquivos[0].conteudo).achados.map((a) => a.decisaoDela), ['CORRIGIR', null])
  const pedido = montarPedido({ pedido: 'Volume', projeto: { nome: 'Casa', etapa: 'ANTEPROJETO' }, rodada: 1 }, [], entregas)
  assert.match(pedido, /01-arquitetura\.json e 01-arquitetura\.svg: Agente de arquitetura, pedida em 2026-12-29, aprovada por ela\. Pedido: Setorizar a casa/)
  assert.match(pedido, /devolvida, sendo refeita\. Ela pediu: Ver níveis/)
})

test('o passo da tela sai do que o agente está fazendo', () => {
  const uso = (name, file_path) => ({ type: 'assistant', message: { content: [{ type: 'tool_use', name, input: { file_path } }] } })
  assert.equal(passoDoEvento(uso('Read', 'C:\\x\\recebido\\planta.pdf')), 'Lendo planta.pdf')
  assert.equal(passoDoEvento(uso('Write', '/x/resultado.json')), 'Preparando a entrega')
  assert.equal(passoDoEvento(uso('Read', '/x/entregas/01-arquitetura.json')), 'Lendo o que os outros agentes fizeram')
  assert.equal(passoDoEvento(uso('Read', '/x/pedido.md')), null)
  assert.equal(passoDoEvento({ type: 'system' }), null)
})

test('resultado fora do formato volta com o que corrigir', () => {
  assert.deepEqual(verificar({ resumo: 'Pronto' }), [])
  assert.equal(verificar(null).length, 1)
  assert.equal(verificar({ resumo: '' }).length, 1)
  assert.match(verificar({ resumo: 'x', tabelas: [{ titulo: 'T', colunas: ['a', 'b'], linhas: [['1']] }] })[0], /tabelas/)
  assert.match(verificar({ resumo: 'x', achados: [{ titulo: 'a', texto: 'b', arquivo: 'p.pdf', pagina: 1, x: 120, y: 5 }] })[0], /achados/)
  assert.match(verificar({ resumo: 'x', volumes: [{ nome: 'a', x: 0, y: 0, z: 0, largura: 0, profundidade: 1, altura: 1, cor: '#ffffff' }] })[0], /volumes/)
})

test('o achado aponta para a versão do arquivo que o agente leu', () => {
  const achado = { titulo: 'a', texto: 'b', pagina: 1, x: 1, y: 2 }
  const r = vincularArquivos(
    { resumo: 'x', extra: 1, achados: [{ ...achado, arquivo: 'recebido/Planta.PDF' }, { ...achado, arquivo: 'outro.pdf' }] },
    [{ id: 'a1', numero: 6, nome: 'Planta.pdf', local: 'planta.pdf' }],
  )
  assert.deepEqual(r.achados.map((a) => [a.n, a.arquivo?.id ?? null]), [[1, 'a1'], [2, null]])
  assert.equal('extra' in r, false)
})

test('os agentes da pasta, do servidor e da tela são os mesmos', () => {
  const pasta = readdirSync(new URL('estudio/.claude/agents/', raiz)).map((f) => f.replace('.md', '')).sort()
  const servidor = [...ler('backend/src/main/java/com/archmind/estudio/Agente.java').matchAll(/^ {4}[A-Z0-9_]+\("([a-z0-9-]+)"/gm)].map((m) => m[1]).sort()
  const tela = [...ler('frontend/src/paginas/dadosEstudio.ts').matchAll(/^ {4}id: '([a-z0-9-]+)'/gm)].map((m) => m[1]).sort()
  assert.deepEqual(servidor, pasta)
  assert.deepEqual(tela, pasta)
  for (const nome of pasta) {
    const texto = ler(`estudio/.claude/agents/${nome}.md`)
    assert.match(texto, new RegExp(`^---\\r?\\nname: ${nome}\\r?\\n`))
    assert.match(texto, /## Preferências da arquiteta/)
  }
  assert.ok(existsSync(new URL('estudio/.claude/trabalho.json', raiz)))
})

test('o 3D vai em arquivo próprio, para o próximo agente e na devolução', () => {
  const cena = { codigo: 'export default function montar(k) {}', fotos: [{ nome: 'Entrada', jpeg: 'AAAA' }] }
  assert.deepEqual(verificarCena(cena.codigo), [])
  assert.equal(verificarCena('const x = 1').length, 1)
  assert.deepEqual(vincularArquivos({ resumo: 'x', cena: 'do agente não vale' }, [], cena), { cena, resumo: 'x' })
  const [e] = prepararEntregas([
    { agente: 'design-3d', agenteNome: 'Agente de design 3D', pedido: 'Sala', criadoEm: '2026-12-30', estado: 'APROVADO', resultado: { resumo: 'x', cena } },
  ])
  assert.deepEqual(e.arquivos.map((a) => a.nome), ['01-design-3d.json', '01-design-3d.cena.js', '01-design-3d-foto-01.jpg'])
  assert.match(e.linha, /foto-01\.jpg \(Entrada\)/)
  assert.equal(e.arquivos[2].conteudo.length, 3)
  assert.deepEqual(JSON.parse(e.arquivos[0].conteudo).cena, { arquivo: '01-design-3d.cena.js' })
  const t = { pedido: 'Sala', projeto: { nome: 'Casa', etapa: 'EXECUTIVO' }, rodada: 2, comentario: 'Mais claro', anterior: { resumo: 'Antes', cena } }
  const pedido = montarPedido(t, [])
  assert.match(pedido, /já está em `cena\.js`/)
  assert.doesNotMatch(pedido, /export default/)
})

test('o cena.md ensina tudo o que o palco oferece', () => {
  const kit = ler('frontend/palco/kit.js').match(/const kit = \{([\s\S]*?)\}/)[1]
  const guia = ler('estudio/cena.md')
  const nomes = kit.split(/[,\s]+/).map((n) => n.replace(/:.*/, '')).filter((n) => n && !['posicionarSol', 'cena'].includes(n))
  for (const n of nomes) assert.match(guia, new RegExp(`\\b${n}\\b`), n)
})
