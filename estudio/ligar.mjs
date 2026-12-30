#!/usr/bin/env node
// Liga a tela Estúdio aos agentes do Claude neste computador. Deixe rodando enquanto o Archmind estiver em uso.
// O sistema roda no Docker e não alcança o Claude do computador, por isso é este programa que busca os pedidos.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { montarPedido, nomeSeguro, passoDoEvento, prepararEntregas, vincularArquivos, verificar } from './trabalho.mjs'

const aqui = dirname(fileURLToPath(import.meta.url))
const windows = process.platform === 'win32'
const ESPERA_MS = 3000
const SINAL_MS = 20_000
const LIMITE_MS = 45 * 60_000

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
const token = env.ESTUDIO_TOKEN || 'estudio-so-neste-computador'

async function chamar(caminho, corpo) {
  return fetch(`${servidor}/api/ponte${caminho}`, {
    method: corpo === undefined ? 'GET' : 'POST',
    headers: { 'X-Estudio-Token': token, ...(corpo === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
    signal: AbortSignal.timeout(60_000),
  })
}

const hora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
const dizer = (texto) => console.log(`${hora()}  ${texto}`)
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

const versaoLigada = versaoDoPrograma()

let filho = null
function encerrar(pid) {
  if (!pid) return
  if (windows) spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' })
  else {
    try {
      process.kill(pid)
    } catch {
      // já terminou
    }
  }
}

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
    const opcoes = { cwd: pasta, env: ambiente, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true }
    const p = windows ? spawn(['claude', ...args].join(' '), { ...opcoes, shell: true }) : spawn('claude', args, opcoes)
    filho = p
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
      filho = null
      const ok = final !== null && !final.is_error
      resolver({ ok, detalhe: ok ? '' : String(final?.result ?? erros ?? '').trim().slice(0, 500) })
    })
  })
}

function lerResultado(pasta) {
  const arquivo = join(pasta, 'resultado.json')
  if (!existsSync(arquivo)) return { erros: ['O arquivo resultado.json não foi criado.'] }
  try {
    const resultado = JSON.parse(readFileSync(arquivo, 'utf8').replace(/^\uFEFF/, ''))
    return { resultado, erros: verificar(resultado) }
  } catch (e) {
    return { erros: [`O resultado.json não é um JSON válido: ${e.message}`] }
  }
}

async function trabalhar(t) {
  const pasta = join(aqui, 'trabalhos', t.id)
  rmSync(pasta, { recursive: true, force: true })
  mkdirSync(join(pasta, 'recebido'), { recursive: true })
  dizer(`${t.agenteNome}: "${t.pedido.slice(0, 70)}" (${t.projeto.nome})`)

  let perdido = false
  let passo = 'Lendo os dados do projeto'
  const avisar = async () => {
    try {
      const r = await chamar(`/trabalhos/${t.id}/passo`, { vez: t.vez, passo })
      if (r.status === 409) {
        perdido = true
        encerrar(filho?.pid)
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
    mkdirSync(join(pasta, 'entregas'))
    for (const a of entregas.flatMap((e) => e.arquivos)) writeFileSync(join(pasta, 'entregas', a.nome), a.conteudo)
    writeFileSync(join(pasta, 'pedido.md'), montarPedido(t, arquivos, entregas))

    let mensagem = 'Leia o pedido.md desta pasta e faça o trabalho. Entregue só o arquivo resultado.json.'
    let saida
    for (let tentativa = 1; tentativa <= 2 && !perdido; tentativa++) {
      const fim = await rodarAgente(t.agente, pasta, mensagem, andar)
      saida = lerResultado(pasta)
      if (saida.erros.length === 0) break
      if (!fim.ok) throw new Error(fim.detalhe || 'O Claude parou antes de terminar')
      if (tentativa === 1) dizer(`${t.agenteNome} vai corrigir a entrega: ${saida.erros.join(' ')}`)
      mensagem = `O resultado.json desta pasta tem problemas. Leia o pedido.md, corrija só o que está errado e grave de novo:\n- ${saida.erros.join('\n- ')}`
    }
    if (perdido) return dizer('Trabalho cancelado ou assumido por outro computador')
    if (saida.erros.length > 0) throw new Error('O agente não conseguiu montar a entrega')

    const r = await chamar(`/trabalhos/${t.id}/resultado`, { vez: t.vez, resultado: vincularArquivos(saida.resultado, arquivos) })
    if (!r.ok) throw new Error('O sistema recusou a entrega do agente')
    dizer(`${t.agenteNome} terminou. Confira na tela Estúdio.`)
    rmSync(pasta, { recursive: true, force: true })
  } catch (e) {
    if (perdido) return
    dizer(`${t.agenteNome} parou: ${e.message}`)
    await chamar(`/trabalhos/${t.id}/falha`, { vez: t.vez, erro: e.message }).catch(() => {})
  } finally {
    clearInterval(sinal)
  }
}

/** Muda quando uma atualização do Archmind troca este programa. */
function versaoDoPrograma() {
  try {
    return ['ligar.mjs', 'trabalho.mjs'].map((f) => readFileSync(join(aqui, f), 'utf8')).join('\0')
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
      encerrar(filho?.pid)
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
