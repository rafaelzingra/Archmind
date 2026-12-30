import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { acharNavegador } from './fotos.mjs'
import { contarPaginas, gerarCaderno, linkPermitido, lerCaderno, montarCaderno } from './caderno.mjs'

const DOMINIOS = ['leroymerlin.com.br', 'tokstok.com.br']
const prancha = (tipo, titulo, corpo = '<p>Texto</p>') => `<section class="prancha" data-tipo="${tipo}" data-titulo="${titulo}">${corpo}</section>`
const CADERNO = [prancha('capa', 'Capa'), prancha('compras', 'Compras'), prancha('montagem', 'Montagem')].join('\n')
const ler = (html) => lerCaderno(html, { dominios: DOMINIOS })
const comExtra = (extra) => CADERNO.replace('<p>Texto</p>', `<p>Texto</p>${extra}`)

test('um caderno mínimo passa e devolve as pranchas', () => {
  const r = ler(CADERNO)
  assert.deepEqual(r.erros, [])
  assert.deepEqual(r.pranchas.map((p) => p.tipo), ['capa', 'compras', 'montagem'])
})

test('recusa tudo o que pode executar ou buscar algo de fora', () => {
  for (const [extra, achado] of [
    ['<script>1</script>', /<script>/],
    ['<iframe src="x"></iframe>', /<iframe>/],
    ['<object data="x"></object>', /<object>/],
    ['<embed src="x">', /<embed>/],
    ['<link rel="stylesheet" href="x">', /<link>/],
    ['<base href="/">', /<base>/],
    ['<meta http-equiv="refresh" content="0">', /<meta>/],
    ['<form action="x"></form>', /<form>/],
    ['<p onclick="x()">a</p>', /on\.\.\./],
    ['<a href="javascript:alert(1)">a</a>', /javascript:/],
    ['<style>@import "x.css";</style>', /@import/],
    ['<div style="background:url(https://x.com/a.png)"></div>', /url\(/],
    ['<img src="https://x.com/a.jpg">', /fora das pastas/],
    ['<img src="../segredo.jpg">', /fora das pastas/],
    ['<svg><image href="http://x.com/a.jpg"/></svg>', /fora das pastas/],
  ]) {
    assert.match(ler(comExtra(extra)).erros.join('\n'), achado, extra)
  }
  assert.deepEqual(ler(comExtra('<img src="fotos/01 Sala.jpg"><div style="background:url(entregas/a.jpg)"></div>')).erros, [])
})

test('imagem das pastas do trabalho e SVG em linha passam', () => {
  const r = ler(comExtra('<img src="fotos/01.jpg"><img src="entregas/02-x-foto-01.jpg"><svg viewBox="0 0 1 1" xmlns="http://www.w3.org/2000/svg"><use href="#a"/></svg>'))
  assert.deepEqual(r.erros, [])
})

test('link só https e de domínio da lista', () => {
  assert.equal(linkPermitido('https://www.leroymerlin.com.br/x', DOMINIOS), true)
  assert.equal(linkPermitido('https://leroymerlin.com.br.mau.com/x', DOMINIOS), false)
  assert.equal(linkPermitido('http://leroymerlin.com.br/x', DOMINIOS), false)
  assert.equal(linkPermitido('https://mau.com/leroymerlin.com.br', DOMINIOS), false)
  assert.deepEqual(ler(comExtra('<a href="https://www.tokstok.com.br/p">Mesa</a>')).erros, [])
  assert.match(ler(comExtra('<a href="https://mau.com/p">Mesa</a>')).erros.join(), /não é de uma loja/)
})

test('confere tipo, quantidade e pranchas obrigatórias', () => {
  assert.match(ler(CADERNO.replace('data-tipo="capa"', 'data-tipo="foo"')).erros.join(), /"foo" não existe/)
  assert.match(ler([prancha('capa', 'Capa'), prancha('compras', 'C')].join('')).erros.join('\n'), /pelo menos 3[\s\S]*montagem/)
  assert.match(ler([prancha('capa', 'Capa'), prancha('compras', 'C'), prancha('compras', 'D')].join('')).erros.join(), /"montagem"/)
  const muitas = [prancha('capa', 'Capa'), prancha('compras', 'C'), prancha('montagem', 'M'), ...Array.from({ length: 22 }, (_, i) => prancha('planta', `P${i}`))].join('')
  assert.match(ler(muitas).erros.join(), /passou de 24/)
  assert.match(ler(`${CADERNO}<p>solta</p>`).erros.join(), /nada fora delas/)
  assert.match(ler(CADERNO.replace('data-titulo="Capa"', 'data-titulo=""')).erros.join(), /data-titulo/)
})

test('o modelo recebe as pranchas, o nome do projeto e o nonce', () => {
  const html = montarCaderno('<p>x</p>', '<b>{{PROJETO}}</b>{{PRANCHAS}}<i>{{DADOS}}</i><u>{{NONCE}}</u>', { projeto: 'Casa <Jatobá>', chave: 'k', nonce: 'n1' })
  assert.equal(html, '<b>Casa &lt;Jatobá&gt;</b><p>x</p><i>{"projeto":"Casa \\u003cJatobá>","chave":"k"}</i><u>n1</u>')
})

test('conta as páginas do PDF', () => {
  assert.equal(contarPaginas(Buffer.from('<< /Type /Pages >> << /Type /Page >> << /Type/Page\n/Parent >>')), 2)
})

// Testes com o navegador real: pulam, com aviso, se não houver Edge nem Chrome
const navegador = acharNavegador()
if (!navegador) console.warn('Aviso: sem Edge nem Chrome, os testes do PDF do caderno foram pulados.')
const comNavegador = navegador ? test : test.skip

async function gerar(corpoCompras, extras = '', mais = {}) {
  const pasta = mkdtempSync(join(tmpdir(), 'caderno-teste-'))
  mkdirSync(join(pasta, 'fotos'))
  const html = [prancha('capa', 'Capa', '<div class="capa-titulo">Sala</div>'), prancha('compras', 'Compras', corpoCompras), prancha('montagem', 'Montagem', `<p>Montar.</p>${extras}`)].join('\n')
  writeFileSync(join(pasta, 'caderno.html'), html)
  try {
    return await gerarCaderno(pasta, navegador, { projeto: 'Casa Jatobá', ...mais })
  } finally {
    rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
}

const TABELA = (a, b, total) => `<table><tr data-soma="compras" data-valor="${a}"><td>Mesa</td><td>${a}</td></tr><tr data-soma="compras" data-valor="${b}"><td>Cadeira</td><td>${b}</td></tr><tr data-soma="compras" data-total data-valor="${total}"><td>Total</td><td>R$ ${total}</td></tr></table>`

comNavegador('gera o PDF A3 com uma página por prancha e uma imagem por prancha', async () => {
  const pasta = mkdtempSync(join(tmpdir(), 'caderno-teste-'))
  writeFileSync(join(pasta, 'caderno.html'), [prancha('capa', 'Capa', '<p>Sala</p>'), prancha('compras', 'Compras', TABELA(100, 50.5, 150.5)), prancha('montagem', 'Montagem')].join(''))
  try {
    const r = await gerarCaderno(pasta, navegador, { projeto: 'Casa Jatobá' })
    assert.deepEqual(r.erros, [])
    assert.equal(r.paginas, 3)
    assert.equal(r.imagens.length, 3)
    assert.equal(r.total, 'R$ 150,50')
  } finally {
    rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})

comNavegador('acusa soma errada, limite estourado e total ausente', async () => {
  assert.match((await gerar(TABELA(100, 50, 160))).erros.join(), /não fecha/)
  assert.match((await gerar(TABELA(100, 50, 150).replace('data-total data-valor="150"', 'data-total data-limite="100" data-valor="150"'))).erros.join(), /passa do limite/)
})

comNavegador('acusa prancha estourada, texto cortado e prancha vazia', async () => {
  assert.match((await gerar('<div style="height:400mm">Grande</div>')).erros.join(), /passa da área útil/)
  assert.match((await gerar('<div style="width:20mm;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Um texto bem comprido que não cabe</div>')).erros.join(), /texto cortado/)
  assert.match((await gerar('<div></div>')).erros.join(), /está vazia/)
})

comNavegador('escala 1:50 faz 1 m de desenho medir 20 mm de papel', async () => {
  const r = await gerar('<p>ok</p>', '<svg data-escala="1:50" viewBox="0 0 2000 1000" xmlns="http://www.w3.org/2000/svg"><rect width="2000" height="1000" class="linha"/></svg>')
  assert.deepEqual(r.erros, [])
  assert.equal(r.escalas.length, 1)
  assert.ok(Math.abs(r.escalas[0].pxPorMetro - 75.6) < 1, `deu ${r.escalas[0].pxPorMetro}`)
})

comNavegador('medida a confirmar sem asterisco é acusada, e exige a lista na Montagem', async () => {
  const sem = await gerar('<p>ok</p>', '<p data-confirmar="vão da porta">Vão 82 cm</p>')
  assert.match(sem.erros.join('\n'), /precisa de asterisco[\s\S]*lista de medidas a confirmar/)
  const bom = await gerar('<p>ok</p>', '<p data-confirmar="vão da porta">Vão 82 cm*</p><ul data-lista-confirmar><li>* vão da porta</li></ul>')
  assert.deepEqual(bom.erros, [])
})

comNavegador('a página não busca nada de fora', async () => {
  // Endereço que só abriria com rede: o navegador roda com todos os nomes bloqueados menos o 127.0.0.1
  const r = await gerar('<p>ok</p>', '<svg width="10mm" height="10mm" viewBox="0 0 1 1" xmlns="http://www.w3.org/2000/svg"><image href="fotos/nao-existe.jpg" width="1" height="1"/></svg>')
  assert.deepEqual(r.erros, [])
})

const desenho = (extra) => `<svg data-escala="1:20"><rect class="movel" x="0" y="0" width="2000" height="1000"/>${extra}</svg>`

comNavegador('o programa desenha a cota, e a cota a confirmar entra na lista da Montagem', async () => {
  const cota = '<g data-cota="h" data-de="0" data-ate="2000" data-em="-400" data-toca="0" data-confirmar="largura do nicho"></g>'
  assert.match((await gerar(desenho(cota))).erros.join('\n'), /lista de medidas a confirmar/)
  assert.deepEqual((await gerar(desenho(cota), '<ul data-lista-confirmar><li>* largura do nicho: medir</li></ul>')).erros, [])
  assert.match((await gerar(desenho('<g data-cota="h" data-de="0" data-em="1"></g>'))).erros.join(), /Cada cota precisa/)
})

comNavegador('acusa texto por cima de texto no desenho e letra pequena', async () => {
  assert.match((await gerar(desenho('<text x="900" y="500">mesa</text><text x="920" y="510">cadeira</text>'))).erros.join(), /"mesa" e "cadeira"/)
  assert.match((await gerar('<p style="font-size:4pt">miúdo</p>')).erros.join(), /letra pequena demais em "miúdo"/)
  assert.deepEqual((await gerar(desenho('<text x="500" y="500">mesa</text><text x="1500" y="500">cadeira</text>'))).erros, [])
})

comNavegador('altura escrita com o sinal trocado acompanha o desenho, e cota longe dele é acusada', async () => {
  const vista = (de, ate) => `<svg data-escala="1:20"><rect class="madeira" x="0" y="-3000" width="2000" height="3000"/><g data-cota="v" data-de="${de}" data-ate="${ate}" data-em="-300"></g></svg>`
  assert.deepEqual((await gerar(vista(0, 3000))).erros, [])
  assert.deepEqual((await gerar(vista(0, -3000))).erros, [])
  assert.match((await gerar(vista(5000, 6000))).erros.join(), /fica fora do desenho/)
})

comNavegador('com erro no caderno, as imagens saem mesmo assim, para o agente ver o que houve', async () => {
  const r = await gerar('<div style="height:400mm">Grande</div>')
  assert.equal(r.pdf, null)
  assert.equal(r.imagens.length, 3)
})
