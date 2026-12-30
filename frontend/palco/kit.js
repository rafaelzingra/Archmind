// Ajudantes que a cena do agente recebe. Documentados para ele em estudio/cena.md: mudou aqui, mude lá.
// Medidas em metros. x: esquerda para a direita. y: altura. z: do fundo (0) para a frente.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const v3 = (p) => new THREE.Vector3(...p)

export function criarKit(cena) {
  let semente = 7
  const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647
  const luzes = [] // { luz, dia, noite }
  const acesos = [] // { material, dia, noite }
  const moveis = [] // o que abre e fecha
  const medidas = new THREE.Group()
  const forro = new THREE.Group() // some na maquete e na planta
  const janelas = []
  const paredesProntas = [] // { eixo, presos }: na maquete, o que está na parede some quando ela fica de costas
  let sol = null
  let contorno = null
  let altura = 2.6
  cena.add(medidas, forro)

  // ---------- materiais ----------
  const mat = (cor, rugosidade = 0.7, metal = 0, extra = {}) =>
    new THREE.MeshStandardMaterial({ color: cor, roughness: rugosidade, metalness: metal, ...extra })

  /** Desenho em canvas repetido a cada `metros` de superfície. */
  function textura(larguraPx, alturaPx, metros, desenhar) {
    const c = document.createElement('canvas')
    c.width = larguraPx
    c.height = alturaPx
    desenhar(c.getContext('2d'), larguraPx, alturaPx, sorte)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    const [mx, my] = Array.isArray(metros) ? metros : [metros, metros]
    t.repeat.set(1 / mx, 1 / my)
    return t
  }

  function tom(cor, claro) {
    const c = new THREE.Color(cor)
    const hsl = {}
    c.getHSL(hsl)
    return `#${c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + claro))).getHexString()}`
  }

  const madeira = (cor = '#b98a5c', { rugosidade = 0.55 } = {}) =>
    mat('#ffffff', rugosidade, 0, {
      map: textura(512, 1024, [0.6, 1.8], (g, w, h) => {
        g.fillStyle = cor
        g.fillRect(0, 0, w, h)
        for (let i = 0; i < 240; i++) {
          const x = sorte() * w
          const amplitude = 2 + sorte() * 9
          const voltas = 1 + Math.floor(sorte() * 2)
          const fase = sorte() * 6.28
          g.strokeStyle = tom(cor, sorte() < 0.75 ? -0.2 : 0.12)
          g.globalAlpha = 0.05 + sorte() * 0.16
          g.lineWidth = 0.6 + sorte() * 2.6
          for (const dx of [-w, 0, w]) {
            g.beginPath()
            for (let y = 0; y <= h; y += 16) g.lineTo(x + dx + Math.sin((y / h) * voltas * 6.2832 + fase) * amplitude, y)
            g.stroke()
          }
        }
      }),
    })

  const placas = (cor = '#ebe6dc', { lado = 0.6, comprimento = lado, rejunte = tom(cor, -0.14), rugosidade = 0.35, mancha = 1 } = {}) =>
    mat('#ffffff', rugosidade, 0, {
      map: textura(1024, 1024, [lado * 2, comprimento * 2], (g, w, h) => {
        for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          const x = (i * w) / 2
          const y = (j * h) / 2
          g.save()
          g.beginPath()
          g.rect(x, y, w / 2, h / 2)
          g.clip()
          g.fillStyle = tom(cor, (sorte() - 0.5) * 0.025 * mancha)
          g.fillRect(x, y, w / 2, h / 2)
          for (let k = 0; k < 40 * mancha; k++) {
            const cx = x + (sorte() * w) / 2
            const cy = y + (sorte() * h) / 2
            const r = 30 + sorte() * 120
            const d = g.createRadialGradient(cx, cy, 0, cx, cy, r)
            d.addColorStop(0, tom(cor, sorte() < 0.5 ? -0.07 : 0.05))
            d.addColorStop(1, 'rgba(0,0,0,0)')
            g.globalAlpha = 0.07
            g.fillStyle = d
            g.fillRect(cx - r, cy - r, 2 * r, 2 * r)
          }
          g.restore()
          g.strokeStyle = rejunte
          g.lineWidth = Math.max(2, (0.002 / lado) * (w / 2))
          g.strokeRect(x, y, w / 2, h / 2)
        }
      }),
    })

  const tecido = (cor = '#6f7d6c', { rugosidade = 1 } = {}) =>
    mat('#ffffff', rugosidade, 0, {
      map: textura(256, 256, 0.25, (g, w, h) => {
        g.fillStyle = cor
        g.fillRect(0, 0, w, h)
        for (let y = 0; y < h; y += 4)
          for (let x = 0; x < w; x += 4) {
            g.globalAlpha = sorte() * 0.3
            g.fillStyle = tom(cor, -0.12)
            g.fillRect(x, y, 4, 2)
            g.fillStyle = tom(cor, 0.1)
            g.fillRect(x, y + 2, 2, 2)
          }
      }),
    })

  const vidro = (cor = '#e8f1f0', opacidade = 0.14) =>
    mat(cor, 0.05, 0, { transparent: true, opacity: opacidade, side: THREE.DoubleSide, depthWrite: false })

  /** Superfície que brilha: fita de LED, tela, lâmpada. `dia` e `noite` são a força do brilho. */
  function aceso(cor = '#ffd9a3', { dia = 0.7, noite = 1 } = {}) {
    const material = new THREE.MeshBasicMaterial({ color: cor })
    acesos.push({ material, cor: new THREE.Color(cor), dia, noite })
    return material
  }

  // ---------- formas ----------
  /** Refaz o mapa da textura em metros, com o veio no comprimento da peça. */
  function emMetros(geo) {
    const g = geo.index ? geo.toNonIndexed() : geo
    g.computeBoundingBox()
    const t = g.boundingBox.getSize(new THREE.Vector3())
    const p = g.attributes.position
    const uv = new Float32Array(p.count * 2)
    const [a, b, c, n] = [0, 1, 2, 3].map(() => new THREE.Vector3())
    const dx = sorte()
    const dy = sorte()
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i)
      b.fromBufferAttribute(p, i + 1)
      c.fromBufferAttribute(p, i + 2)
      n.crossVectors(b.clone().sub(a), c.clone().sub(a))
      const q = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)]
      const eixo = q.indexOf(Math.max(...q))
      let [u, v] = [0, 1, 2].filter((k) => k !== eixo)
      const tam = [t.x, t.y, t.z]
      if (tam[u] > tam[v]) [u, v] = [v, u]
      ;[a, b, c].forEach((q3, k) => uv.set([q3.getComponent(u) + dx, q3.getComponent(v) + dy], (i + k) * 2))
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    return g
  }

  function malha(geo, material, { pai = cena, nome = '', sombra = true } = {}) {
    const m = new THREE.Mesh(geo, material)
    m.castShadow = sombra && !material.transparent && !material.isMeshBasicMaterial
    m.receiveShadow = true
    m.name = nome
    pai.add(m)
    return m
  }

  /** Caixa pelos limites. `raio` arredonda as quinas. */
  function caixa([x0, x1], [y0, y1], [z0, z1], material, { raio = 0, ...o } = {}) {
    const [l, a, p] = [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)]
    if (!(l > 0 && a > 0 && p > 0)) throw new Error(`Caixa${o.nome ? ` "${o.nome}"` : ''} com medida zero ou inválida: ${l} x ${a} x ${p}`)
    const r = Math.min(raio, l / 2.05, a / 2.05, p / 2.05)
    const m = malha(emMetros(r > 0 ? new RoundedBoxGeometry(l, a, p, 3, r) : new THREE.BoxGeometry(l, a, p)), material, o)
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    return m
  }

  /** Cilindro de um ponto a outro. `raio` pode ser [começo, fim]. */
  function barra(a, b, raio, material, o) {
    const [r0, r1] = Array.isArray(raio) ? raio : [raio, raio]
    const d = v3(b).sub(v3(a))
    const m = malha(new THREE.CylinderGeometry(r1, r0, d.length(), 28), material, o)
    m.position.copy(v3(a)).addScaledVector(d, 0.5)
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
    return m
  }

  /** Peça redonda girada em volta do eixo vertical. `perfil`: [[raio, altura], ...] de baixo para cima. */
  function torno(perfil, [x, y, z], material, o) {
    const m2 = material.clone()
    m2.side = THREE.DoubleSide
    const m = malha(new THREE.LatheGeometry(perfil.map(([r, h]) => new THREE.Vector2(r, h)), 48), m2, o)
    m.position.set(x, y, z)
    return m
  }

  /** Tubo que passa pelos pontos. */
  const tubo = (pontos, raio, material, o) =>
    malha(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pontos.map(v3)), Math.max(16, pontos.length * 10), raio, 14), material, o)

  /** Chapa recortada. `pontos` em [x, y]; a espessura cresce em z. Gire ou mova o que ela devolve. */
  function recorte(pontos, espessura, material, { furos = [], ...o } = {}) {
    const f = new THREE.Shape(pontos.map((p) => new THREE.Vector2(...p)))
    for (const h of furos) f.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(...p))))
    return malha(new THREE.ExtrudeGeometry(f, { depth: espessura, bevelEnabled: false }), material, o)
  }

  function grupo([x, y, z] = [0, 0, 0], { giro = 0, pai = cena, nome = '' } = {}) {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    g.rotation.y = giro
    g.name = nome
    pai.add(g)
    return g
  }

  /** A mesma forma em muitos lugares. Cada posição: [x, y, z] ou { em, giro, escala }. */
  function repetir(geo, material, posicoes, { pai = cena, nome = '', sombra = true } = {}) {
    const m = new THREE.InstancedMesh(geo, material, posicoes.length)
    const o = new THREE.Object3D()
    posicoes.forEach((p, i) => {
      const { em = p, giro = [0, 0, 0], escala = 1 } = Array.isArray(p) ? {} : p
      o.position.set(...em)
      o.rotation.set(...(Array.isArray(giro) ? giro : [0, giro, 0]))
      o.scale.set(...(Array.isArray(escala) ? escala : [escala, escala, escala]))
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.castShadow = sombra
    m.receiveShadow = true
    m.name = nome
    pai.add(m)
    return m
  }

  /** Painel de ripas verticais que preenche os limites. As ripas correm em x ou, com eixo 'z', em z. */
  function ripado([x0, x1], [y0, y1], [z0, z1], material, { ripa = 0.03, vao = 0.02, eixo = 'x', ...o } = {}) {
    const [a, b] = eixo === 'x' ? [x0, x1] : [z0, z1]
    const n = Math.max(1, Math.floor((b - a + vao) / (ripa + vao)))
    const passo = n > 1 ? (b - a - ripa) / (n - 1) : 0
    const [l, p] = eixo === 'x' ? [ripa, z1 - z0] : [x1 - x0, ripa]
    return repetir(
      emMetros(new THREE.BoxGeometry(l, y1 - y0, p)),
      material,
      Array.from({ length: n }, (_, i) => {
        const c = a + ripa / 2 + i * passo
        return eixo === 'x' ? [c, (y0 + y1) / 2, (z0 + z1) / 2] : [(x0 + x1) / 2, (y0 + y1) / 2, c]
      }),
      o,
    )
  }

  // ---------- ambiente ----------
  /** Grupo com x ao longo da parede, y para cima e z para dentro do ambiente. */
  function eixoDaParede(de, ate, pai) {
    const g = grupo([de[0], 0, de[1]], { pai })
    g.rotation.y = -Math.atan2(ate[1] - de[1], ate[0] - de[0])
    return g
  }

  function formaComVaos(comprimento, alt, vaos) {
    const f = new THREE.Shape([[0, 0], [comprimento, 0], [comprimento, alt], [0, alt]].map((p) => new THREE.Vector2(...p)))
    for (const v of vaos) {
      if (!(v.de >= 0 && v.ate > v.de && v.ate <= comprimento + 1e-6 && v.topo > v.base && v.topo <= alt + 1e-6))
        throw new Error(`Vão fora da parede: de ${v.de} a ${v.ate}, base ${v.base}, topo ${v.topo}, em parede de ${comprimento.toFixed(2)} x ${alt}`)
      f.holes.push(new THREE.Path([[v.de, v.base], [v.de, v.topo], [v.ate, v.topo], [v.ate, v.base]].map((p) => new THREE.Vector2(...p))))
    }
    return f
  }

  const completarVao = (v) => (v.tipo === 'porta' ? { base: 0, topo: 2.1, ...v } : v.tipo === 'janela' ? { base: 1, topo: 2.1, ...v } : { base: 0, topo: 2.1, ...v })

  function esquadria(parede, v, espessura) {
    const g = grupo([0, 0, 0], { pai: parede })
    const cor = mat(v.cor ?? (v.tipo === 'porta' ? '#f1efe9' : '#2b2d2c'), 0.45)
    const o = { pai: g, nome: v.tipo }
    const e = 0.045
    const z = [-Math.min(espessura, 0.1), 0.012]
    caixa([v.de, v.de + e], [v.base, v.topo], z, cor, o)
    caixa([v.ate - e, v.ate], [v.base, v.topo], z, cor, o)
    caixa([v.de, v.ate], [v.topo - e, v.topo], z, cor, o)
    if (v.tipo === 'janela') {
      caixa([v.de, v.ate], [v.base, v.base + e], z, cor, o)
      const folhas = v.folhas ?? Math.max(1, Math.round((v.ate - v.de) / 0.8))
      const passo = (v.ate - v.de) / folhas
      for (let i = 1; i < folhas; i++) caixa([v.de + i * passo - 0.02, v.de + i * passo + 0.02], [v.base, v.topo], [-0.06, -0.02], cor, o)
      caixa([v.de + e, v.ate - e], [v.base + e, v.topo - e], [-0.045, -0.038], vidro(), o)
    } else {
      const eixo = grupo([v.abre === 'direita' ? v.ate - e : v.de + e, 0, 0], { pai: g, nome: 'folha da porta' })
      const s = v.abre === 'direita' ? -1 : 1
      const l = v.ate - v.de - 2 * e
      const f = { pai: eixo, nome: 'folha da porta' }
      caixa([Math.min(0, s * l), Math.max(0, s * l)], [0.006, v.topo - e], [-0.045, -0.005], cor, f)
      for (const lado of [0, -0.05]) barra([s * (l - 0.06), 1.02, lado + 0.03], [s * (l - 0.18), 1.02, lado + 0.03], 0.009, mat('#8d9092', 0.3, 0.9), f)
      abrir(eixo, (t) => (eixo.rotation.y = -s * t * 1.5))
    }
    return g
  }

  const sombreador = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })

  /**
   * Cômodo fechado: piso, forro, paredes que somem vistas por fora, janelas e portas.
   * `paredes` tem fundo, direita, frente e esquerda, ou P1, P2... quando há `contorno`.
   * Os vãos de cada parede são medidos em x (fundo e frente) ou em z (esquerda e direita).
   */
  function ambiente({ largura, profundidade, altura: alt = 2.6, contorno: pontos, piso = placas(), teto = mat('#f5f3ee', 1), cor = '#ece7de', rodape = '#f4f1ea', paredes = {} }) {
    altura = alt
    const retangulo = !pontos
    contorno = pontos ?? [[0, 0], [largura, 0], [largura, profundidade], [0, profundidade]]
    if (contorno.flat().some((n) => !Number.isFinite(n))) throw new Error('ambiente precisa de largura e profundidade, ou de contorno, em metros')
    const area = contorno.reduce((s, [x, z], i) => {
      const [x2, z2] = contorno[(i + 1) % contorno.length]
      return s + x * z2 - x2 * z
    }, 0)
    if (area < 0) throw new Error('O contorno precisa seguir a ordem fundo, direita, frente, esquerda')
    const nomes = retangulo ? ['fundo', 'direita', 'frente', 'esquerda'] : contorno.map((_, i) => `P${i + 1}`)
    for (const n of Object.keys(paredes)) if (!nomes.includes(n)) throw new Error(`Parede "${n}" não existe. Use ${nomes.join(', ')}`)

    const forma = new THREE.Shape(contorno.map(([x, z]) => new THREE.Vector2(x, z)))
    const chao = malha(new THREE.ShapeGeometry(forma), piso.clone(), { nome: 'piso' })
    chao.material.side = THREE.BackSide
    chao.rotation.x = Math.PI / 2
    chao.userData = { chao: true, casca: true }
    const cobertura = malha(new THREE.ShapeGeometry(forma), teto, { nome: 'forro', pai: forro, sombra: false })
    cobertura.rotation.x = Math.PI / 2
    cobertura.position.y = alt
    cobertura.userData.casca = true
    const tampa = malha(new THREE.ShapeGeometry(forma), sombreador)
    tampa.rotation.x = Math.PI / 2
    tampa.position.y = alt + 0.05
    tampa.userData = { casca: true, invisivel: true }
    tampa.castShadow = true

    const eixos = {}
    contorno.forEach((de, i) => {
      const ate = contorno[(i + 1) % contorno.length]
      const nome = nomes[i]
      const c = Math.hypot(ate[0] - de[0], ate[1] - de[1])
      const g = eixoDaParede(de, ate)
      const def = paredes[nome] ?? {}
      // Em sala retangular ela mede tudo em x e z; frente e esquerda correm ao contrário
      const inverte = retangulo && i >= 2
      const vaos = (def.vaos ?? []).map(completarVao).map((v) => (inverte ? { ...v, de: c - v.ate, ate: c - v.de } : v))
      const f = new THREE.ShapeGeometry(formaComVaos(c, alt, vaos))
      const m = malha(f, def.material ?? mat(def.cor ?? cor, 0.95), { pai: g, nome: `parede ${nome}`, sombra: false })
      m.userData.casca = true
      const fora = malha(new THREE.ExtrudeGeometry(formaComVaos(c, alt + 0.05, vaos), { depth: 0.12, bevelEnabled: false }), sombreador, { pai: g })
      fora.position.z = -0.125
      fora.castShadow = true
      fora.userData = { casca: true, invisivel: true }
      const lado = { eixo: g, comprimento: c, presos: [] }
      paredesProntas.push(lado)
      const corte = caixa([-0.12, c + 0.12], [alt - 0.02, alt], [-0.12, 0], mat('#3f423f', 0.9), { pai: g, sombra: false })
      corte.userData = { casca: true, maquete: true }
      lado.corte = corte
      if (rodape) {
        const portas = vaos.filter((v) => v.base < 0.1).sort((a, b) => a.de - b.de)
        let x = 0
        for (const v of [...portas, { de: c, ate: c }]) {
          if (v.de - x > 0.02) caixa([x, v.de], [0, 0.08], [0, 0.012], mat(rodape, 0.6), { pai: g }).userData.casca = true
          x = v.ate
        }
      }
      for (const v of vaos) {
        if (v.tipo) lado.presos.push(esquadria(g, v, 0.12))
        g.updateMatrixWorld(true)
        if (v.tipo !== 'porta')
          janelas.push({
            centro: g.localToWorld(new THREE.Vector3((v.de + v.ate) / 2, (v.base + v.topo) / 2, 0)),
            dentro: new THREE.Vector3(0, 0, 1).transformDirection(g.matrixWorld),
            area: (v.ate - v.de) * (v.topo - v.base),
          })
      }
      g.traverse((o) => (o.userData.casca ??= true))
      eixos[nome] = g
    })
    if (retangulo) {
      medida([0, 0.02, profundidade + 0.15], [largura, 0.02, profundidade + 0.15])
      medida([largura + 0.15, 0.02, 0], [largura + 0.15, 0.02, profundidade])
      medida([0.02, 0, 0.05], [0.02, alt, 0.05])
    }
    return eixos
  }

  /** Parede interna com espessura e dois lados. `de` e `ate` em [x, z]; os vãos contam a partir de `de`. */
  function divisoria({ de, ate, espessura = 0.12, altura: alt = altura, vaos = [], material = mat('#ece7de', 0.95) }) {
    const c = Math.hypot(ate[0] - de[0], ate[1] - de[1])
    const g = eixoDaParede(de, ate)
    const prontos = vaos.map(completarVao)
    const m = malha(new THREE.ExtrudeGeometry(formaComVaos(c, alt, prontos), { depth: espessura, bevelEnabled: false }), material, { pai: g, nome: 'divisória' })
    m.position.z = -espessura
    for (const v of prontos) if (v.tipo) esquadria(g, v, espessura)
    return g
  }

  // ---------- luz ----------
  /** Lâmpada. Sem `para`, ilumina em volta; com `para`, vira foco. Fica fraca de dia e forte à noite. */
  function lampada(em, { cor = '#ffd2a0', forca = 1, alcance = 5, para = null, abertura = 0.9, sombra = false } = {}) {
    const luz = para ? new THREE.SpotLight(cor, 1, alcance, abertura, 0.7, 1.7) : new THREE.PointLight(cor, 1, alcance, 1.8)
    luz.position.set(...em)
    if (para) {
      luz.target.position.set(...para)
      cena.add(luz.target)
    }
    if (sombra) {
      luz.castShadow = true
      luz.shadow.mapSize.set(1024, 1024)
      luz.shadow.bias = -0.002
      luz.shadow.normalBias = 0.02
    }
    cena.add(luz)
    luzes.push({ luz, dia: forca * (para ? 2 : 0.6), noite: forca * (para ? 9 : 3) })
    return luz
  }

  /** De onde vem o sol, em [x, y, z] a partir do centro do ambiente. */
  const posicionarSol = (em) => (sol = em)

  // ---------- medidas, movimento e plantas ----------
  function medida(a, b, texto) {
    const [p, q] = [v3(a), v3(b)]
    const linha = new THREE.LineBasicMaterial({ color: '#c8401f', depthTest: false, transparent: true })
    const dir = q.clone().sub(p).normalize()
    const lado = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(dir)
    const pontas = [p, q].flatMap((r) => [r.clone().addScaledVector(lado, 0.05), r.clone().addScaledVector(lado, -0.05)])
    const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([p, q, ...pontas]), linha)
    l.renderOrder = 8
    const rotulo = texto ?? `${p.distanceTo(q).toFixed(2).replace('.', ',')} m`
    const c = document.createElement('canvas')
    const g = c.getContext('2d')
    g.font = '600 44px system-ui, sans-serif'
    c.width = Math.ceil(g.measureText(rotulo).width) + 40
    c.height = 68
    g.font = '600 44px system-ui, sans-serif'
    g.fillStyle = '#ffffff'
    g.beginPath()
    g.roundRect(0, 0, c.width, c.height, 14)
    g.fill()
    g.fillStyle = '#a5310f'
    g.textBaseline = 'middle'
    g.fillText(rotulo, 20, 36)
    const mapa = new THREE.CanvasTexture(c)
    mapa.colorSpace = THREE.SRGBColorSpace
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapa, depthTest: false, sizeAttenuation: false, toneMapped: false }))
    s.userData.largura = (c.width / c.height) * 0.045
    l.userData.vertical = s.userData.vertical = Math.abs(dir.y) > 0.9
    s.position.copy(p).lerp(q, 0.5)
    s.renderOrder = 9
    medidas.add(l, s)
  }

  /** Faz o objeto abrir e fechar com um toque. `mover` recebe de 0 (fechado) a 1 (aberto). */
  function abrir(objeto, mover, { aberto = false } = {}) {
    const m = { t: aberto ? 1 : 0, meta: aberto ? 1 : 0, mover }
    objeto.traverse((o) => (o.userData.movel = m))
    mover(m.t)
    moveis.push(m)
    return m
  }

  /** Planta com vaso à parte. tipo: 'folhagem', 'palmeira' ou 'pendente'. */
  function planta([x, y, z], { altura: alt = 1.2, abertura = alt * 0.4, tipo = 'folhagem', cor = '#4f7a45', hastes, ...o } = {}) {
    const g = grupo([x, y, z], { nome: 'planta', ...o })
    const n = hastes ?? (tipo === 'palmeira' ? 12 : tipo === 'pendente' ? 26 : 14)
    const caule = mat(tom(cor, -0.12), 0.9)
    const folhas = []
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832 + sorte() * 0.7
      const r = abertura * (0.45 + sorte() * 0.55)
      const h = alt * (0.6 + sorte() * 0.4)
      const [cx, sz] = [Math.cos(a), Math.sin(a)]
      const curva =
        tipo === 'pendente'
          ? new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(cx * r, alt * 0.25, sz * r), new THREE.Vector3(cx * r * 1.25, -h * 0.6, sz * r * 1.25))
          : new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(cx * r * 0.25, h * (tipo === 'palmeira' ? 1.1 : 0.75), sz * r * 0.25), new THREE.Vector3(cx * r, h * (tipo === 'palmeira' ? 0.75 : 1), sz * r))
      malha(new THREE.TubeGeometry(curva, 10, 0.003 + alt * 0.0015, 5), caule, { pai: g, nome: 'planta' })
      const pares = tipo === 'folhagem' ? 5 : 16
      for (let k = 1; k <= pares; k++) {
        const t = tipo === 'folhagem' ? 0.45 + (k / pares) * 0.55 : 0.15 + (k / pares) * 0.85
        const p = curva.getPoint(t)
        const d = curva.getTangent(t)
        const tam = tipo === 'folhagem' ? 0.06 + alt * 0.07 * (0.6 + sorte() * 0.6) : abertura * 0.42 * Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.85 + 0.25)
        for (const lado of tipo === 'folhagem' ? [sorte() < 0.5 ? -1 : 1] : [-1, 1]) {
          const giro = Math.atan2(d.x, d.z) + lado * (tipo === 'folhagem' ? 0.4 + sorte() : 0.95)
          folhas.push({ em: p.toArray(), giro: [tipo === 'folhagem' ? sorte() * 0.7 - 0.45 : 0.25, giro, 0], escala: [tam * (tipo === 'folhagem' ? 0.55 : 0.16), tam, tam] })
        }
      }
    }
    // Folha dobrada no meio, com a ponta caída; nasce na origem e cresce em z
    const f = new THREE.PlaneGeometry(1, 1, 4, 6)
    const p = f.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2
      const t = p.getY(i) + 0.5
      const l = Math.sin(Math.PI * Math.pow(t, 0.75)) * 0.5
      p.setXYZ(i, u * l, Math.abs(u) * l * 0.28 - t * t * 0.3, t)
    }
    f.computeVertexNormals()
    const verdes = [cor, tom(cor, 0.05), tom(cor, -0.06)]
    verdes.forEach((c, i) => {
      const parte = folhas.filter((_, k) => k % verdes.length === i)
      if (parte.length) repetir(f, mat(c, 0.65, 0, { side: THREE.DoubleSide }), parte, { pai: g, nome: 'planta' })
    })
    return g
  }

  const kit = {
    THREE, cena, mat, madeira, placas, tecido, vidro, aceso, textura, tom, sorte,
    malha, caixa, barra, torno, tubo, recorte, grupo, repetir, ripado,
    ambiente, divisoria, lampada, sol: posicionarSol, medida, abrir, planta, forro,
  }
  const estado = { luzes, acesos, moveis, medidas, forro, janelas, paredes: paredesProntas, sol: () => sol, contorno: () => contorno, altura: () => altura }
  return { kit, estado }
}
