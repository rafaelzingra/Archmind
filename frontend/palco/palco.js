// Palco do 3D: recebe a cena escrita pelo agente, monta e cuida de luz, passeio, vistas, medidas e fotos.
// Roda sempre em um quadro isolado (sandbox, sem rede): a cena é código que não foi escrito por nós.
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { criarKit } from './kit.js'

const $ = (id) => document.getElementById(id)
const avisar = (m) => window.parent.postMessage(m, '*')
const tela = $('tela')
const aviso = $('aviso')

let modulo = null
let falhou = false
function falhar(e) {
  if (falhou) return
  falhou = true
  aviso.textContent = 'Não consegui montar este 3D.'
  aviso.hidden = false
  $('controles').hidden = true
  const pilha = String(e?.stack ?? '')
    .split('\n')
    .map((l) => l.match(/blob:[^)\s]*?:(\d+):\d+/)?.[1])
    .find(Boolean)
  avisar({ tipo: 'erro', mensagem: `${e?.message ?? e}${pilha ? ` (linha ${pilha} da cena.js)` : ''}`.slice(0, 500) })
}
addEventListener('error', (e) => falhar(e.error ?? e.message))
addEventListener('unhandledrejection', (e) => falhar(e.reason))

let renderer
let semPlaca = false // sem placa de vídeo, o processador desenha: a tela usa sombra menor, e as fotos continuam na melhor
try {
  renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true })
} catch {
  falhar(new Error('Este navegador não abriu o 3D'))
}

const camera = new THREE.PerspectiveCamera(60, 1, 0.03, 400)
camera.rotation.order = 'YXZ'
let orbita, ambienteLuz
let cena = null
let estado = null
let limites = null // caixa de tudo o que a cena tem
let vistas = []
let vista = 0
let versao = null
let noite = false
let modo = 'passeio'
let sujo = 0
const pintar = (n = 2) => (sujo = Math.max(sujo, n))
let sol, ceu, geral, centroLuz, entrada
const pos = new THREE.Vector3(0, 1.6, 0)
let giro = 0
let inclina = 0
let voo = null
let destino = null
let ocupado = null // mapa de onde há móvel, para não atravessar

if (renderer) {
  const gl = renderer.getContext()
  semPlaca = /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER))
  renderer.setPixelRatio(semPlaca ? 1 : Math.min(devicePixelRatio || 1, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = THREE.NeutralToneMapping
  ambienteLuz = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
  orbita = new OrbitControls(camera, tela)
  orbita.enabled = false
  orbita.maxPolarAngle = Math.PI * 0.495
  orbita.addEventListener('change', () => pintar())
}

function fundoDoCeu(cores, horizonte) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const g = c.getContext('2d')
  const d = g.createLinearGradient(0, 0, 0, 512)
  cores.forEach((cor, i) => d.addColorStop([0, 0.42, 0.5, 0.53, 1][i], cor))
  g.fillStyle = d
  g.fillRect(0, 0, 1024, 512)
  g.filter = 'blur(5px)'
  let s = 11
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 150; i++) {
    g.fillStyle = horizonte(r)
    g.beginPath()
    g.arc(r() * 1024, 264 + r() * 14, 5 + r() * 15, 0, 7)
    g.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.mapping = THREE.EquirectangularReflectionMapping
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
const fundos = {
  dia: fundoDoCeu(['#7fb2e2', '#cfe3f2', '#eef3ee', '#a9b89a', '#8d9c7d'], (r) => `hsl(${95 + r() * 30} ${18 + r() * 14}% ${34 + r() * 18}%)`),
  noite: fundoDoCeu(['#060a18', '#17203c', '#2a3150', '#121713', '#0c100d'], (r) => `hsl(220 20% ${6 + r() * 5}%)`),
  maquete: new THREE.Color('#dfe2df'),
}

function dentro(x, z, folga = 0) {
  const c = estado.contorno()
  if (!c) return true
  let sim = false
  for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
    const [[xi, zi], [xj, zj]] = [c[i], c[j]]
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) sim = !sim
    if (folga) {
      const t = Math.max(0, Math.min(1, ((x - xi) * (xj - xi) + (z - zi) * (zj - zi)) / ((xj - xi) ** 2 + (zj - zi) ** 2)))
      if (Math.hypot(x - xi - t * (xj - xi), z - zi - t * (zj - zi)) < folga) return false
    }
  }
  return sim
}

/** Confere o que dá para conferir sozinho. As frases vão para o agente corrigir. */
function examinar() {
  const avisos = new Set()
  limites = new THREE.Box3()
  ocupado = []
  const b = new THREE.Box3()
  const c = estado.contorno()
  let pecas = 0
  cena.updateMatrixWorld(true)
  cena.traverse((o) => {
    if (!o.isMesh || o.userData.invisivel) return
    pecas++
    b.setFromObject(o)
    const n = o.name || 'peça sem nome'
    if (![...b.min.toArray(), ...b.max.toArray()].every(Number.isFinite)) return void avisos.add(`"${n}" tem medida inválida`)
    limites.union(b)
    if (o.userData.casca) return
    if (b.min.y < 1.5 && b.max.y > 0.25) ocupado.push(Object.assign(b.clone(), { planta: n === 'planta' }))
    if (!c || n === 'planta') return
    const xs = c.map((p) => p[0])
    const zs = c.map((p) => p[1])
    const fora = Math.max(Math.min(...xs) - b.min.x, b.max.x - Math.max(...xs), Math.min(...zs) - b.min.z, b.max.z - Math.max(...zs), -b.min.y, b.max.y - estado.altura())
    if (fora > 0.03) avisos.add(`"${n}" passa ${fora.toFixed(2)} m para fora do ambiente`)
  })
  // Prateleira, quadro e painel presos em uma parede somem com ela na maquete
  for (const o of cena.children) {
    if (o === estado.medidas || o === estado.forro || o.isLight || estado.paredes.some((p) => p.eixo === o)) continue
    b.setFromObject(o)
    if (b.isEmpty() || b.min.y < 0.3 || o.userData.casca) continue
    const cantos = [[b.min.x, b.min.z], [b.min.x, b.max.z], [b.max.x, b.min.z], [b.max.x, b.max.z]]
    const preso = estado.paredes.find((p) => {
      const l = cantos.map(([x, z]) => p.eixo.worldToLocal(new THREE.Vector3(x, 0, z)))
      return l.every((q) => q.z < 0.5 && q.x > -0.05 && q.x < p.comprimento + 0.05) && l.some((q) => q.z < 0.12)
    })
    if (preso) preso.presos.push(o)
  }
  if (pecas === 0) throw new Error('A cena não tem nenhuma peça')
  if (pecas > 6000) avisos.add(`São ${pecas} peças soltas. Use repetir() para o que se repete`)
  return [...avisos].slice(0, 20)
}

function acenderLuzes() {
  const centro = limites.getCenter(new THREE.Vector3())
  const raio = Math.max(1.5, limites.getSize(new THREE.Vector3()).length() / 2)
  cena.environment = ambienteLuz
  geral = new THREE.HemisphereLight('#fffaf0', '#b8a58c', 1)
  sol = new THREE.DirectionalLight('#ffe3bd', 1)
  const maior = [...estado.janelas].sort((a, b) => b.area - a.area)[0]
  const escolhido = estado.sol()
  if (escolhido) {
    sol.target.position.copy(centro)
    sol.position.set(...escolhido).normalize().multiplyScalar(raio * 2.5).add(centro)
  } else if (maior) {
    // Entra em diagonal pela maior janela
    const d = maior.dentro
    const lado = new THREE.Vector3(-d.z, 0, d.x)
    sol.target.position.copy(maior.centro)
    sol.position.copy(maior.centro).addScaledVector(d, -raio * 1.7).addScaledVector(lado, raio * 0.8).add(new THREE.Vector3(0, raio * 1.35, 0))
  } else {
    sol.target.position.copy(centro)
    sol.position.copy(centro).add(new THREE.Vector3(raio * 1.1, raio * 1.9, raio * 1.3))
  }
  sol.castShadow = true
  sol.shadow.mapSize.setScalar(semPlaca && !fotografando ? 1024 : 4096)
  Object.assign(sol.shadow.camera, { left: -raio * 1.4, right: raio * 1.4, top: raio * 1.4, bottom: -raio * 1.4, near: 0.1, far: raio * 6 })
  sol.shadow.bias = -0.0005
  sol.shadow.normalBias = 0.02
  sol.shadow.radius = 3
  cena.add(geral, sol, sol.target)
  ceu = []
  const total = estado.janelas.reduce((s, j) => s + j.area, 0)
  for (const j of estado.janelas.slice(0, 6)) {
    const l = new THREE.PointLight('#e6f0ff', 1, raio * 3, 1.4)
    l.position.copy(j.centro).addScaledVector(j.dentro, 0.7)
    l.userData.forca = (j.area / total) * raio * 1.6
    cena.add(l)
    ceu.push(l)
  }
  // Luz fraca do alto, com sombra: assenta os móveis no piso
  centroLuz = null
  if (estado.contorno()) {
    centroLuz = new THREE.PointLight('#fff3e2', 1, 0, 1.2)
    centroLuz.position.set(centro.x, estado.altura() - 0.35, centro.z)
    centroLuz.castShadow = true
    centroLuz.shadow.mapSize.set(1024, 1024)
    centroLuz.shadow.bias = -0.003
    centroLuz.shadow.normalBias = 0.03
    centroLuz.shadow.radius = 6
    centroLuz.userData.forca = Math.max(1, raio * 0.7)
    cena.add(centroLuz)
  }
}

function hora() {
  const interno = !!estado.contorno()
  sol.intensity = noite ? 0 : 3.4
  geral.intensity = noite ? (interno ? 0.2 : 0.35) : interno ? 0.8 : 1.3
  cena.environmentIntensity = noite ? 0.12 : 0.36
  for (const l of ceu) l.intensity = noite ? 0 : l.userData.forca
  if (centroLuz) centroLuz.intensity = centroLuz.userData.forca * (noite ? (estado.luzes.length ? 0.35 : 1.6) : 0.5)
  for (const { luz, dia, noite: n } of estado.luzes) luz.intensity = noite ? n : dia
  for (const a of estado.acesos) a.material.color.copy(a.cor).multiplyScalar(noite ? a.noite : a.dia)
  $('hora').setAttribute('aria-pressed', noite)
  fundo()
  renderer.shadowMap.needsUpdate = true
  pintar()
}

function fundo() {
  const maquete = modo === 'orbita' && estado.contorno()
  cena.background = maquete ? fundos.maquete : noite ? fundos.noite : fundos.dia
  estado.forro.visible = !maquete
  cena.traverse((o) => {
    if (o.userData.maquete) o.visible = !!maquete
  })
}

function desenhar() {
  const maquete = modo === 'orbita'
  for (const p of estado.paredes) {
    const deFrente = p.eixo.worldToLocal(camera.position.clone()).z > 0
    for (const o of p.presos) o.visible = !maquete || deFrente
    p.corte.visible = maquete && deFrente
  }
  // O rótulo da medida tem o mesmo tamanho em qualquer vista. De cima, a altura não aparece
  const escala = Math.tan((camera.fov * Math.PI) / 360) / 0.6
  const deCima = camera.getWorldDirection(new THREE.Vector3()).y < -0.95
  for (const o of estado.medidas.children) {
    o.visible = !(deCima && o.userData.vertical)
    if (o.isSprite) o.scale.set(o.userData.largura * escala, 0.045 * escala, 1)
  }
  renderer.render(cena, camera)
}

const pontoValido = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite)

function vistasDaCena() {
  const dadas = (modulo.vistas ?? []).map((v) => {
    if (!v?.nome || !pontoValido(v.de) || !pontoValido(v.para)) throw new Error('Cada vista precisa de nome, de: [x, y, z] e para: [x, y, z]')
    return { nome: String(v.nome).slice(0, 30), de: v.de, para: v.para, orbita: !!v.orbita, campo: v.campo }
  })
  const c = limites.getCenter(new THREE.Vector3())
  const t = limites.getSize(new THREE.Vector3())
  const r = Math.max(t.x, t.z, t.y)
  if (dadas.length === 0) dadas.push({ nome: 'Geral', de: [c.x + r * 0.9, c.y + r * 0.6, c.z + r * 1.3], para: c.toArray(), orbita: true })
  if (estado.contorno()) {
    // Olha pelo canto que tem menos móvel alto na frente
    const peso = (sx, sz) =>
      ocupado.reduce((s, b) => {
        const m = b.getCenter(new THREE.Vector3())
        const perto = (m.x - c.x) * sx > t.x * 0.2 || (m.z - c.z) * sz > t.z * 0.2
        return perto && !b.planta && b.max.y > 1.3 ? s + Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * (b.max.y - b.min.y) : s
      }, sz < 0 ? 1.5 : 0)
    const [sx, sz] = [[1, 1], [-1, 1], [1, -1], [-1, -1]].reduce((a, b) => (peso(...b) < peso(...a) - 0.05 ? b : a))
    dadas.push({ nome: 'Maquete', de: [c.x + sx * r * 0.95, r * 1.25, c.z + sz * r * 1.25], para: [c.x, 0.5, c.z], orbita: true, extra: true })
    dadas.push({ nome: 'Planta', de: [c.x, Math.max(t.x, t.z) * 4 + 1, c.z + 0.02], para: [c.x, 0, c.z], orbita: true, campo: 18, extra: true })
  }
  return dadas
}

function enquadrar() {
  const [l, a] = [tela.clientWidth, tela.clientHeight]
  if (!l || !a) return
  if (!fotografando) renderer.setSize(l, a, false)
  camera.aspect = fotografando ? 1.5 : l / a
  const v = vistas[vista]
  const base = v?.campo ?? (modo === 'orbita' ? 40 : 62)
  // Em tela em pé, abre o campo para a largura não ficar um corredor
  camera.fov = camera.aspect >= 1.2 ? base : Math.min(88, (2 * Math.atan((Math.tan((base * Math.PI) / 360) * 1.2) / camera.aspect) * 180) / Math.PI)
  camera.updateProjectionMatrix()
  pintar()
}

function irPara(i, direto = false) {
  vista = i
  const v = vistas[i]
  modo = v.orbita ? 'orbita' : 'passeio'
  destino = null
  orbita.enabled = false
  $('alavanca').hidden = modo === 'orbita' || !matchMedia('(pointer: coarse)').matches
  for (const b of $('vistas').children) b.setAttribute('aria-pressed', Number(b.dataset.i) === i)
  fundo()
  enquadrar()
  const [de, para] = [new THREE.Vector3(...v.de), new THREE.Vector3(...v.para)]
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(de, para, new THREE.Vector3(0, 1, 0)))
  voo = { t: 0, p0: camera.position.clone(), q0: camera.quaternion.clone(), p1: de, q1: q, para }
  if (direto || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    voo.t = 1
    pousar()
  }
  pintar()
}

function pousar() {
  camera.position.copy(voo.p1)
  camera.quaternion.copy(voo.q1)
  if (modo === 'orbita') {
    orbita.target.copy(voo.para)
    orbita.enabled = true
    orbita.update()
  } else {
    pos.copy(voo.p1)
    const e = new THREE.Euler().setFromQuaternion(voo.q1, 'YXZ')
    giro = e.y
    inclina = e.x
  }
  voo = null
}

function descartar(raiz) {
  raiz.traverse((o) => {
    o.geometry?.dispose()
    for (const m of [o.material].flat().filter(Boolean)) {
      m.map?.dispose()
      m.dispose()
    }
  })
}

async function montar(id) {
  if (cena) descartar(cena)
  versao = id
  cena = new THREE.Scene()
  const k = criarKit(cena)
  estado = k.estado
  await modulo.default({ ...k.kit, versao: id })
  const avisos = examinar()
  acenderLuzes()
  estado.medidas.visible = $('medidas').getAttribute('aria-pressed') === 'true'
  vistas = vistasDaCena()
  $('vistas').replaceChildren(...vistas.map((v, i) => botao(v.nome, () => irPara(i), { i })))
  for (const b of $('versoes').children) b.setAttribute('aria-pressed', b.dataset.v === id)
  hora()
  return avisos
}

function botao(texto, acao, dados) {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = texto
  Object.assign(b.dataset, dados)
  b.setAttribute('aria-pressed', 'false')
  b.addEventListener('click', acao)
  return b
}

async function receber(codigo) {
  const url = URL.createObjectURL(new Blob([codigo], { type: 'text/javascript' }))
  modulo = await import(/* @vite-ignore */ url)
  if (typeof modulo.default !== 'function') throw new Error('A cena.js precisa ter "export default function montar(kit)"')
  const versoes = modulo.versoes ?? []
  if (!Array.isArray(versoes) || versoes.some((v) => !v?.id || !v?.nome)) throw new Error('`versoes` precisa ser uma lista de { id, nome }')
  $('versoes').replaceChildren(
    ...versoes.map((v) =>
      botao(v.nome, async () => {
        const i = vista
        await montar(v.id)
        irPara(Math.min(i, vistas.length - 1), true)
      }, { v: v.id }),
    ),
  )
  const avisos = await montar(versoes[0]?.id ?? null)
  irPara(0, true)
  aviso.hidden = true
  $('controles').hidden = false
  setTimeout(() => ($('dica').hidden = true), 8000)
  avisar({ tipo: 'montada', avisos, versoes: versoes.map((v) => v.id) })
}

let fotografando = false
/** Uma foto por vista e por versão, mais a primeira à noite. */
async function fotografar() {
  fotografando = true
  const fotos = []
  const [l, a] = [1200, 800]
  renderer.setPixelRatio(1)
  renderer.setSize(l, a, false)
  if (sol.shadow.mapSize.x < 4096) {
    sol.shadow.mapSize.setScalar(4096)
    sol.shadow.map?.dispose()
    sol.shadow.map = null
    renderer.shadowMap.needsUpdate = true
  }
  let idDaVersao = null
  const tirar = (nome, noturna = false) => {
    desenhar()
    fotos.push({ nome, versao: idDaVersao, noturna, dados: tela.toDataURL('image/jpeg', 0.86) })
  }
  const versoes = modulo.versoes?.length ? modulo.versoes : [null]
  for (const v of versoes) {
    if (v && v.id !== versao) await montar(v.id)
    idDaVersao = v?.id ?? null
    const p = v ? `${v.nome} - ` : ''
    for (let i = 0; i < vistas.length; i++) {
      irPara(i, true)
      estado.medidas.visible = vistas[i].nome === 'Planta'
      tirar(p + vistas[i].nome)
      estado.medidas.visible = false
    }
    irPara(0, true)
    noite = true
    hora()
    tirar(`${p}${vistas[0].nome} à noite`, true)
    noite = false
    hora()
  }
  avisar({ tipo: 'fotos', fotos })
}

// ---------- passeio ----------
const teclas = {}
const alavanca = { x: 0, y: 0 }
const livre = (x, z) => dentro(x, z, 0.2) && !ocupado.some((b) => x > b.min.x - 0.18 && x < b.max.x + 0.18 && z > b.min.z - 0.18 && z < b.max.z + 0.18)

function andar(dt) {
  let f = (teclas.w || teclas.arrowup ? 1 : 0) - (teclas.s || teclas.arrowdown ? 1 : 0) - alavanca.y
  let l = (teclas.d ? 1 : 0) - (teclas.a ? 1 : 0) + alavanca.x
  const g = (teclas.arrowleft ? 1 : 0) - (teclas.arrowright ? 1 : 0)
  if (g) {
    giro += g * dt * 1.8
    pintar()
  }
  let vx = -Math.sin(giro) * f + Math.cos(giro) * l
  let vz = -Math.cos(giro) * f - Math.sin(giro) * l
  if (f || l) destino = null
  else if (destino) {
    const d = Math.hypot(destino.x - pos.x, destino.z - pos.z)
    if (d < 0.05) destino = null
    else [vx, vz] = [(destino.x - pos.x) / d, (destino.z - pos.z) / d]
  }
  if (vx || vz) {
    const passo = Math.min(dt * (estado.contorno() ? 1.6 : 3.5), 0.2)
    const [nx, nz] = [pos.x + vx * passo, pos.z + vz * passo]
    // Quem já está em lugar apertado pode sair dele
    const preso = !livre(pos.x, pos.z)
    if (preso || livre(nx, nz)) {
      if (!preso || dentro(nx, nz, 0.05) || !dentro(pos.x, pos.z)) pos.set(nx, pos.y, nz)
      else destino = null
    } else if (Math.abs(vx) > 0.05 && livre(nx, pos.z)) pos.x = nx
    else if (Math.abs(vz) > 0.05 && livre(pos.x, nz)) pos.z = nz
    else destino = null
    pos.y += (1.6 - pos.y) * Math.min(1, dt * 5)
    pintar()
  }
  camera.position.copy(pos)
  camera.rotation.set(inclina, giro, 0)
}

let ultimo = performance.now()
function quadro(agora) {
  requestAnimationFrame(quadro)
  if (!cena || falhou || fotografando || !vistas.length) return
  // Em computador lento, a viagem e as portas pulam quadros em vez de demorar mais. Andar vai em passos curtos, para não atravessar móvel
  const passou = (agora - ultimo) / 1000
  const dt = Math.min(0.05, passou)
  const salto = Math.min(0.4, passou)
  ultimo = agora
  for (const m of estado.moveis)
    if (m.t !== m.meta) {
      m.t = m.meta > m.t ? Math.min(m.meta, m.t + salto * 1.6) : Math.max(m.meta, m.t - salto * 1.6)
      m.mover(m.t * m.t * (3 - 2 * m.t))
      renderer.shadowMap.needsUpdate = true
      pintar()
    }
  if (voo) {
    voo.t = Math.min(1, voo.t + salto / 1.1)
    const s = voo.t * voo.t * (3 - 2 * voo.t)
    camera.position.lerpVectors(voo.p0, voo.p1, s)
    camera.quaternion.slerpQuaternions(voo.q0, voo.q1, s)
    if (voo.t === 1) pousar()
    pintar()
  } else if (modo === 'passeio') andar(dt)
  if (sujo > 0) {
    sujo--
    desenhar()
  }
}

if (renderer) {
  let toque = null
  const raio = new THREE.Raycaster()
  tela.addEventListener('pointerdown', (e) => {
    $('dica').hidden = true
    toque = toque ? { ...toque, varios: true } : { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, andou: 0 }
    if (modo === 'passeio') tela.setPointerCapture(e.pointerId)
  })
  tela.addEventListener('pointermove', (e) => {
    if (!toque || e.pointerId !== toque.id) return
    const [dx, dy] = [e.clientX - toque.x, e.clientY - toque.y]
    Object.assign(toque, { x: e.clientX, y: e.clientY, andou: Math.max(toque.andou, Math.hypot(e.clientX - toque.x0, e.clientY - toque.y0)) })
    if (modo === 'passeio' && !voo && toque.andou > 5) {
      const s = ((camera.fov * Math.PI) / 180 / tela.clientHeight) * 1.15
      giro += dx * s
      inclina = THREE.MathUtils.clamp(inclina + dy * s, -1.35, 1.35)
      pintar()
    }
  })
  const soltar = (e) => {
    if (!toque || e.pointerId !== toque.id) return
    const t = toque
    toque = null
    if (e.type !== 'pointerup' || t.varios || t.andou > 8 || voo) return
    const r = tela.getBoundingClientRect()
    raio.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera)
    const alvo = raio.intersectObjects(cena.children, true).find((h) => h.object.isMesh && !h.object.userData.invisivel && h.object.visible)
    if (!alvo) return
    const movel = alvo.object.userData.movel
    if (movel) movel.meta = movel.meta ? 0 : 1
    else if (modo === 'passeio' && (alvo.object.userData.chao || alvo.point.y < 0.05)) destino = alvo.point.clone()
    pintar()
  }
  tela.addEventListener('pointerup', soltar)
  tela.addEventListener('pointercancel', soltar)
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'BUTTON') return
    if (e.key.startsWith('Arrow')) e.preventDefault()
    teclas[e.key.toLowerCase()] = 1
  })
  addEventListener('keyup', (e) => delete teclas[e.key.toLowerCase()])
  addEventListener('blur', () => Object.keys(teclas).forEach((k) => delete teclas[k]))
  const al = $('alavanca')
  const mover = (e) => {
    const r = al.getBoundingClientRect()
    const x = (e.clientX - r.left - r.width / 2) / 40
    const y = (e.clientY - r.top - r.height / 2) / 40
    const m = Math.max(1, Math.hypot(x, y))
    Object.assign(alavanca, { x: x / m, y: y / m })
    al.firstElementChild.style.transform = `translate(${alavanca.x * 30}px, ${alavanca.y * 30}px)`
  }
  al.addEventListener('pointerdown', (e) => {
    al.setPointerCapture(e.pointerId)
    mover(e)
  })
  al.addEventListener('pointermove', (e) => al.hasPointerCapture(e.pointerId) && mover(e))
  for (const t of ['pointerup', 'pointercancel'])
    al.addEventListener(t, () => {
      Object.assign(alavanca, { x: 0, y: 0 })
      al.firstElementChild.style.transform = ''
    })
  $('hora').addEventListener('click', () => {
    noite = !noite
    hora()
  })
  $('medidas').addEventListener('click', () => {
    estado.medidas.visible = !estado.medidas.visible
    $('medidas').setAttribute('aria-pressed', estado.medidas.visible)
    pintar()
  })
  new ResizeObserver(enquadrar).observe(tela)
  requestAnimationFrame(quadro)
}

// Só quem abriu o quadro manda nele
addEventListener('message', (e) => {
  if (e.source !== window.parent || falhou) return
  if (e.data?.tipo === 'cena' && !modulo) receber(String(e.data.codigo)).catch(falhar)
  if (e.data?.tipo === 'fotografar' && modulo) fotografar().catch(falhar)
})
if (!falhou) avisar({ tipo: 'pronto' })
