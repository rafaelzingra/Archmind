#!/usr/bin/env node
// Liga a tela Estúdio aos agentes do Claude neste computador. Deixe rodando enquanto o Archmind estiver em uso.
// O sistema roda no Docker e não alcança o Claude do computador, por isso é este programa que busca os pedidos.
import { spawn, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { gerarCaderno, lerCaderno } from './caderno.mjs'
import { acharNavegador, fotografar } from './fotos.mjs'
import { encerrar, encerrarTudo, grupo, liberar, registrar } from './processos.mjs'
import {
  FOTOS_MAXIMO_BYTES,
  montarPedido,
  nomeSeguro,
  passoDoEvento,
  prepararEntregas,
  selecionarFotos,
  vincularArquivos,
  verificar,
  verificarCena,
  verificarFase,
  verificarVersoes,
} from './trabalho.mjs'

const aqui = dirname(fileURLToPath(import.meta.url))
const windows = process.platform === 'win32'
const ESPERA_MS = 3000
/** Parar o trabalho na tela precisa chegar aqui em poucos segundos. */
const SINAL_MS = 3000
const LIMITE_MS = 75 * 60_000
const CONSERTOS = 2
/** O caderno tem muitas páginas para acertar de uma vez. */
const CONSERTOS_DO_CADERNO = 5
/** Quantas vezes o agente olha as fotos do próprio 3D e melhora, antes de entregar. */
const OLHADAS = 2
/** O sistema recusa a entrega acima de 8 MB, com a cena e o resto do resultado. */
const FOTOS_LIMITE_DURO = 7 * 1024 * 1024

function lerEnv() {
  const arquivo = join(aqui, '..', '.env')
  if (!existsSync(arquivo)) return {}
  return Object.fromEntries(
    readFileSync(arquivo, 'utf8')
      .split(/\r?\n/)
      .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/))
      .filter(Boolean)
      .map((m) => [m[1], m[2].replace(/^(["'])(.*)\1$/, '$2')]),
  )
}

const env = { ...lerEnv(), ...process.env }
const servidor = env.ARCHMIND_URL ?? `http://localhost:${env.SERVER_PORT || 8080}`
const tela = env.ARCHMIND_TELA ?? `http://localhost:${env.FRONTEND_PORT || 5173}`
const token = env.ESTUDIO_TOKEN || 'estudio-so-neste-computador'

async function chamar(caminho, corpo) {
  return fetch(`${servidor}/api/ponte${caminho}`, {
    method: corpo === undefined ? 'GET' : 'POST',
    headers: { 'X-Estudio-Token': token, ...(corpo === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
    signal: AbortSignal.timeout(60_000),
  })
}

async function enviarCaderno(id, vez, pdf) {
  return fetch(`${servidor}/api/ponte/trabalhos/${id}/caderno?vez=${encodeURIComponent(vez)}`, {
    method: 'POST',
    headers: { 'X-Estudio-Token': token, 'Content-Type': 'application/pdf' },
    body: pdf,
    signal: AbortSignal.timeout(120_000),
  })
}

const hora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
const dizer = (texto) => console.log(`${hora()}  ${texto}`)
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

const versaoLigada = versaoDoPrograma()

/** Roda o agente na pasta do trabalho: ele só enxerga o pedido, os arquivos e as entregas deste projeto. */
function rodarAgente(agente, pasta, mensagem, aoAndar) {
  // Nenhum argumento tem espaço: no Windows o "claude" pode ser um .cmd e precisa passar pelo shell.
  const args = [
    '-p', '--agent', agente, '--settings', '../../.claude/trabalho.json',
    '--permission-mode', 'dontAsk', '--strict-mcp-config', '--output-format', 'stream-json', '--verbose',
    '--no-session-persistence', // dados do cliente não ficam no histórico do Claude
  ]
  const ambiente = { ...process.env }
  delete ambiente.ANTHROPIC_API_KEY // usa a conta do Claude deste computador, nunca cobrança por chave
  return new Promise((resolver) => {
    const opcoes = { cwd: pasta, env: ambiente, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, ...grupo }
    const p = registrar(windows ? spawn(['claude', ...args].join(' '), { ...opcoes, shell: true }) : spawn('claude', args, opcoes))
    let final = null
    let erros = ''
    const limite = setTimeout(() => encerrar(p.pid), LIMITE_MS)
    p.on('error', (e) => {
      erros += e.message
    })
    p.stderr.on('data', (d) => {
      erros = (erros + d).slice(-2000)
    })
    p.stdin.on('error', () => {})
    p.stdin.end(mensagem)
    createInterface({ input: p.stdout }).on('line', (linha) => {
      let evento
      try {
        evento = JSON.parse(linha)
      } catch {
        return
      }
      if (evento.type === 'result') final = evento
      const passo = passoDoEvento(evento)
      if (passo) aoAndar(passo)
    })
    p.on('close', () => {
      clearTimeout(limite)
      const ok = final !== null && !final.is_error
      resolver({ ok, detalhe: ok ? '' : String(final?.result ?? erros ?? '').trim().slice(0, 500) })
    })
  })
}

/** Fotografa o 3D do trabalho em fotos/. Sem navegador ou sem a tela no ar, segue sem as fotos. */
async function verCena(pasta, cena) {
  const navegador = acharNavegador(env)
  if (!navegador) return dizer('Não achei o Edge nem o Chrome. O 3D vai sem a conferência das fotos.')
  let r
  try {
    const palco = await fetch(`${tela}/palco.html`, { signal: AbortSignal.timeout(30_000) })
    if (!palco.ok) throw new Error(`a tela respondeu ${palco.status}`)
    r = await fotografar(cena, Buffer.from(await palco.arrayBuffer()), navegador)
  } catch (e) {
    return dizer(`Não consegui fotografar o 3D: ${e.message}`)
  }
  if (r.erro) return r
  rmSync(join(pasta, 'fotos'), { recursive: true, force: true })
  mkdirSync(join(pasta, 'fotos'))
  const usados = new Set()
  const nomes = r.fotos.map((f, i) => {
    const nome = nomeSeguro(`${String(i + 1).padStart(2, '0')} ${f.nome}.jpg`, usados)
    writeFileSync(join(pasta, 'fotos', nome), f.jpeg)
    return nome
  })
  const { fotos, bytes } = selecionarFotos(r.fotos)
  if (bytes > FOTOS_LIMITE_DURO) throw new Error(`As fotos do 3D somam ${(bytes / 1048576).toFixed(1)} MB mesmo com o mínimo de 2 por versão. Deixe a cena mais simples ou com menos versões.`)
  if (bytes > FOTOS_MAXIMO_BYTES) dizer(`Aviso: as fotos do 3D somam ${(bytes / 1048576).toFixed(1)} MB mesmo com o mínimo de 2 por versão.`)
  return { nomes, avisos: r.avisos, versoes: r.versoes, fotos: fotos.map((f) => ({ nome: f.nome, versao: f.versao, jpeg: f.jpeg.toString('base64') })) }
}

const mensagemDasFotos = ({ nomes, avisos }) =>
  [
    'O seu 3D montou. Agora veja como ele ficou: leia o pedido.md, abra todas as fotos e confira a cena.js.',
    ...nomes.map((n) => `- fotos/${n}`),
    ...(avisos.length > 0 ? ['A conferência automática avisou:', ...avisos.map((a) => `- ${a}`)] : []),
    'Olhe como a arquiteta olharia, com exigência: medida e lugar errados, móvel que parece caixa, peça que flutua ou atravessa, vista tapada, luz ou cor ruim, o que ela pediu e não aparece. Corrija a cena.js. Se mudar algo que o resultado.json descreve, corrija nele também. Se estiver bom, não mude nada.',
  ].join('\n')

/** Monta o caderno.html da pasta, confere e gera o PDF. Sem navegador não há caderno: o trabalho falha com a frase clara. */
async function verCaderno(pasta, t) {
  const navegador = acharNavegador(env)
  if (!navegador) throw new Error('Não achei o Edge nem o Chrome neste computador, e o caderno precisa de um deles para virar PDF. Instale um dos dois e peça de novo.')
  const r = await gerarCaderno(pasta, navegador, { projeto: t.projeto.nome })
  if (r.erros.length > 0) {
    const ver = r.imagens.length > 0 ? ['As páginas, como estão agora, ficaram em caderno-paginas/, com o número da prancha: abra as que têm problema antes de corrigir.'] : []
    return { erros: [...r.erros.map((e) => `No caderno: ${e}`), ...ver] }
  }
  return {
    erros: [],
    avisos: r.avisos,
    paginas: r.paginas,
    pranchas: r.pranchas,
    total: r.total,
    imagens: r.imagens.map((i) => `caderno-paginas/${basename(i)}`),
    pdf: readFileSync(r.pdf),
  }
}

/** Mesmo formato da mensagem das fotos do 3D. */
export const mensagemDoCaderno = ({ imagens, avisos }) =>
  [
    'O seu caderno montou. Agora veja como ele ficou: abra todas as páginas, uma a uma, e confira o caderno.html.',
    ...imagens.map((n) => `- ${n}`),
    ...(avisos.length > 0 ? ['A conferência automática avisou:', ...avisos.map((a) => `- ${a}`)] : []),
    'Olhe como a arquiteta olharia, com exigência: texto cortado ou colado, cota sobreposta, desenho fora de escala, página vazia ou apertada, medida que não bate com o 3D, produto sem código ou link. Corrija o caderno.html. Se estiver bom, não mude nada.',
  ].join('\n')

const lerSeExiste = (arquivo) => (existsSync(arquivo) ? readFileSync(arquivo, 'utf8').replace(/^\uFEFF/, '') : null)

function lerResultado(pasta, regras) {
  const arquivo = join(pasta, 'resultado.json')
  if (!existsSync(arquivo)) return { erros: ['O arquivo resultado.json não foi criado.'] }
  try {
    const resultado = JSON.parse(readFileSync(arquivo, 'utf8').replace(/^\uFEFF/, ''))
    return { resultado, erros: verificar(resultado, regras) }
  } catch (e) {
    return { erros: [`O resultado.json não é um JSON válido: ${e.message}`] }
  }
}

/** No Windows o arquivo pode demorar a soltar depois que o processo morre. */
function apagarPasta(pasta) {
  try {
    rmSync(pasta, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
  } catch {
    dizer('Não consegui apagar a pasta do trabalho parado: ' + pasta)
  }
}

async function trabalhar(t) {
  liberar()
  const pasta = join(aqui, 'trabalhos', t.id)
  rmSync(pasta, { recursive: true, force: true })
  mkdirSync(pasta, { recursive: true })
  // Trabalho do escritório (Instagram) não tem projeto: sem recebido/ nem entregas/
  if (t.projeto) mkdirSync(join(pasta, 'recebido'))
  dizer(`${t.agenteNome}: "${t.pedido.slice(0, 70)}" (${t.projeto?.nome ?? 'escritório'})`)
  const ig = t.escritorio?.instagram
  const regras = {
    agente: t.agente,
    // Os nomes ficam aqui, no computador dela: nunca vão ao pedido.md
    proibidos: t.escritorio?.proibidos ?? [],
    semNumeros: t.agente === 'instagram' && (ig?.semanas ?? []).length === 0 && (ig?.publicacoes ?? []).length === 0,
  }

  let perdido = false
  let passo = 'Lendo os dados do projeto'
  const avisar = async () => {
    try {
      const r = await chamar(`/trabalhos/${t.id}/passo`, { vez: t.vez, passo })
      if (r.status === 409) {
        perdido = true
        encerrarTudo()
      }
    } catch {
      // servidor fora do ar por um instante: o próximo sinal tenta de novo
    }
  }
  const sinal = setInterval(avisar, SINAL_MS)
  const andar = (novo) => {
    if (novo === passo) return
    passo = novo
    void avisar()
  }

  try {
    const usados = new Set()
    const arquivos = []
    for (const a of t.arquivos) {
      const nome = nomeSeguro(a.nome, usados)
      const r = await chamar(`/trabalhos/${t.id}/arquivos/${a.id}/${a.numero}`)
      if (!r.ok) throw new Error(`Não consegui abrir o arquivo ${a.nome}`)
      writeFileSync(join(pasta, 'recebido', nome), Buffer.from(await r.arrayBuffer()))
      arquivos.push({ ...a, local: nome })
    }
    const entregas = prepararEntregas(t.entregas ?? [])
    if (t.projeto) mkdirSync(join(pasta, 'entregas'))
    for (const a of entregas.flatMap((e) => e.arquivos)) writeFileSync(join(pasta, 'entregas', a.nome), a.conteudo)
    writeFileSync(join(pasta, 'pedido.md'), montarPedido(t, arquivos, entregas))

    if (t.agente !== 'instagram') copyFileSync(join(aqui, 'cena.md'), join(pasta, 'cena.md'))
    if (t.agente === 'projeto-executivo') copyFileSync(join(aqui, 'caderno.md'), join(pasta, 'caderno.md'))
    if ((t.comentario || t.fasePedida) && t.anterior?.cena) writeFileSync(join(pasta, 'cena.js'), t.anterior.cena.codigo)

    let mensagem = 'Leia o pedido.md desta pasta e faça o trabalho. Entregue o arquivo resultado.json e, se o trabalho tiver 3D, também o cena.js.' + (t.agente === 'projeto-executivo' ? ' O projeto executivo também leva o caderno.html: o caderno.md ensina a escrever.' : '')
    let boa = null // última entrega que passou em tudo
    let consertos = 0
    let olhadas = 0
    while (!perdido) {
      const fim = await rodarAgente(t.agente, pasta, mensagem, andar)
      if (perdido) break
      const { resultado, erros } = lerResultado(pasta, regras)
      const cena = lerSeExiste(join(pasta, 'cena.js'))
      if (cena !== null) erros.push(...verificarCena(cena))
      const html = lerSeExiste(join(pasta, 'caderno.html'))
      if (html !== null) erros.push(...(t.agente === 'projeto-executivo' ? lerCaderno(html).erros : ['O caderno.html só vale no agente de projeto executivo. Apague-o.']))
      if (erros.length === 0) erros.push(...verificarFase(resultado, t, cena !== null))
      let fotos = null
      if (erros.length === 0 && cena !== null && cena !== boa?.cena) {
        andar('Conferindo o 3D')
        fotos = await verCena(pasta, cena)
        if (fotos?.erro) erros.push(`O cena.js não montou: ${fotos.erro}`)
      }
      const versoes = cena === boa?.cena ? boa?.versoes : fotos?.versoes
      if (erros.length === 0) erros.push(...verificarVersoes(resultado, versoes, t))
      // A ordem é cena, fotos, caderno: o caderno usa as fotos novas e só segue se a cena montou
      let caderno = null
      // Fotos refeitas também pedem o caderno de novo: ele leva as imagens e as medidas do 3D
      if (erros.length === 0 && html !== null && (html !== boa?.html || fotos !== null)) {
        andar('Montando o caderno')
        caderno = await verCaderno(pasta, t)
        erros.push(...caderno.erros)
      }
      if (erros.length === 0) {
        boa = {
          resultado,
          cena,
          versoes,
          fotos: cena === boa?.cena ? boa?.fotos : fotos?.fotos,
          html,
          caderno: html === null ? null : (caderno ?? boa?.caderno),
        }
        if (!fim.ok || (!fotos && !caderno) || olhadas === OLHADAS) break
        olhadas++
        mensagem = [fotos && mensagemDasFotos(fotos), caderno && mensagemDoCaderno(caderno)].filter(Boolean).join('\n\n')
        continue
      }
      if (!fim.ok || consertos === (html === null ? CONSERTOS : CONSERTOS_DO_CADERNO)) {
        // Uma melhoria que não deu certo não joga fora a entrega que já estava boa
        if (boa) break
        if (fim.ok) dizer(`O que ficou sem corrigir: ${erros.join(' ')}`)
        throw new Error(fim.ok ? 'O agente não conseguiu montar a entrega' : fim.detalhe || 'O Claude parou antes de terminar')
      }
      consertos++
      dizer(`${t.agenteNome} vai corrigir a entrega: ${erros.join(' ')}`)
      mensagem = `A entrega desta pasta tem problemas. Leia o pedido.md, corrija só o que está errado e grave de novo:\n- ${erros.join('\n- ')}`
    }
    if (perdido) return dizer('Trabalho parado ou assumido por outro computador')

    // O PDF vai primeiro: o sistema só aceita `caderno` no resultado se ele já chegou
    let resumoDoCaderno = null
    if (boa.caderno) {
      const e = await enviarCaderno(t.id, t.vez, boa.caderno.pdf)
      if (e.status === 409) perdido = true
      if (perdido) return dizer('Trabalho parado ou assumido por outro computador')
      if (!e.ok) throw new Error('O sistema recusou o PDF do caderno')
      resumoDoCaderno = { paginas: boa.caderno.paginas, pranchas: boa.caderno.pranchas, total: boa.caderno.total }
    }
    const r = await chamar(`/trabalhos/${t.id}/resultado`, { vez: t.vez, resultado: vincularArquivos(boa.resultado, arquivos, boa.cena && { codigo: boa.cena, versoes: boa.versoes ?? [], fotos: boa.fotos ?? [] }, resumoDoCaderno) })
    if (r.status === 409) perdido = true
    if (perdido) return dizer('Trabalho parado ou assumido por outro computador')
    if (!r.ok) throw new Error('O sistema recusou a entrega do agente')
    dizer(`${t.agenteNome} terminou. Confira na tela Estúdio.`)
    rmSync(pasta, { recursive: true, force: true })
  } catch (e) {
    if (perdido) return
    dizer(`${t.agenteNome} parou: ${e.message}`)
    const r = await chamar(`/trabalhos/${t.id}/falha`, { vez: t.vez, erro: e.message }).catch(() => null)
    if (r?.status === 409) perdido = true // parado enquanto falhava: o resto é só limpar
  } finally {
    clearInterval(sinal)
    if (perdido) {
      encerrarTudo()
      apagarPasta(pasta)
    }
  }
}

/** Muda quando uma atualização do Archmind troca este programa. */
function versaoDoPrograma() {
  try {
    return ['ligar.mjs', 'trabalho.mjs', 'fotos.mjs', 'caderno.mjs', 'processos.mjs'].map((f) => readFileSync(join(aqui, f), 'utf8')).join('\0')
  } catch {
    return null // atualização no meio da troca dos arquivos
  }
}

/** Continua na mesma janela com o programa novo, e só termina quando ele terminar. */
function recarregar() {
  dizer('O Archmind foi atualizado. Recarregando os agentes.')
  const novo = spawn(process.execPath, [fileURLToPath(import.meta.url)], { stdio: 'inherit' })
  for (const s of ['SIGINT', 'SIGTERM']) {
    process.removeAllListeners(s)
    process.on(s, () => novo.kill(s))
  }
  novo.on('error', (e) => {
    console.error(`Não consegui recarregar: ${e.message}. Feche esta janela e abra o Archmind de novo.`)
    process.exit(1)
  })
  novo.on('close', (codigo) => process.exit(codigo ?? 0))
}

async function principal() {
  const versao = windows
    ? spawnSync('claude --version', { encoding: 'utf8', shell: true })
    : spawnSync('claude', ['--version'], { encoding: 'utf8' })
  if (versao.status !== 0) {
    console.error('Não achei o Claude neste computador. Instale o Claude Code, entre na conta e abra de novo.')
    process.exit(1)
  }
  for (const s of ['SIGINT', 'SIGTERM']) {
    process.on(s, () => {
      encerrarTudo()
      process.exit(0)
    })
  }
  dizer('Agentes do Estúdio ligados. Deixe esta janela aberta.')
  let fora = false
  let mudou = null
  for (;;) {
    // Só recarrega entre trabalhos, e quando os arquivos já pararam de mudar
    const agora = versaoDoPrograma()
    if (agora !== versaoLigada) {
      if (agora !== null && agora === mudou) return recarregar()
      mudou = agora
      await esperar(ESPERA_MS)
      continue
    }
    mudou = null
    try {
      const r = await chamar('/proximo', {})
      if (r.status === 403) {
        console.error('O sistema recusou este programa. O ESTUDIO_TOKEN do .env precisa ser o mesmo do Docker.')
        process.exit(1)
      }
      if (fora && r.ok) dizer('Sistema de volta')
      if (r.ok) fora = false
      if (r.status === 200) {
        await trabalhar(await r.json())
        continue
      }
    } catch {
      if (!fora) dizer(`Esperando o sistema em ${servidor}`)
      fora = true
    }
    await esperar(ESPERA_MS)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await principal()
