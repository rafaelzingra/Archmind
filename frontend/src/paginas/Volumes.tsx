import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Volume } from './dadosEstudio'

/**
 * Estudo de volume em metros. No desenho, x vai para a direita, y vai da frente para o fundo e z é a altura.
 * No three.js a altura é y e o fundo é -z. A cena abre vista da frente, um pouco pela direita.
 */
export default function Volumes({ volumes }: { volumes: Volume[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [falhou, setFalhou] = useState(false)

  useEffect(() => {
    const caixa = ref.current
    if (!caixa) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true })
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFalhou(true)
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    caixa.appendChild(renderer.domElement)

    const cena = new THREE.Scene()
    cena.background = new THREE.Color('#f4f6f5')
    const descartar: { dispose: () => void }[] = [renderer]
    const tudo = new THREE.Box3()
    for (const v of volumes) {
      const geo = new THREE.BoxGeometry(v.largura, v.altura, v.profundidade)
      const mat = new THREE.MeshStandardMaterial({ color: v.cor, roughness: 0.85 })
      const bloco = new THREE.Mesh(geo, mat)
      bloco.position.set(v.x + v.largura / 2, v.z + v.altura / 2, -(v.y + v.profundidade / 2))
      bloco.castShadow = bloco.receiveShadow = true
      const bordas = new THREE.EdgesGeometry(geo)
      const linha = new THREE.LineBasicMaterial({ color: '#15201c' })
      bloco.add(new THREE.LineSegments(bordas, linha))
      cena.add(bloco)
      tudo.expandByObject(bloco)
      descartar.push(geo, mat, bordas, linha)
    }
    const centro = tudo.getCenter(new THREE.Vector3())
    const raio = Math.max(tudo.getSize(new THREE.Vector3()).length() / 2, 0.5)

    const chaoGeo = new THREE.CircleGeometry(raio * 3, 64)
    const chaoMat = new THREE.MeshStandardMaterial({ color: '#e3e8e6' })
    const chao = new THREE.Mesh(chaoGeo, chaoMat)
    chao.rotation.x = -Math.PI / 2
    chao.position.set(centro.x, tudo.min.y - raio * 0.002, centro.z)
    chao.receiveShadow = true
    cena.add(chao, new THREE.HemisphereLight('#ffffff', '#b9c4bf', 1.8))
    descartar.push(chaoGeo, chaoMat)

    const sol = new THREE.DirectionalLight('#fff4e0', 2.4)
    sol.position.copy(centro).add(new THREE.Vector3(raio * 1.5, raio * 2.5, raio * 1.2))
    sol.target.position.copy(centro)
    sol.castShadow = true
    sol.shadow.mapSize.set(2048, 2048)
    Object.assign(sol.shadow.camera, { left: -raio * 2, right: raio * 2, top: raio * 2, bottom: -raio * 2, near: raio * 0.1, far: raio * 8 })
    sol.shadow.normalBias = raio * 0.005
    cena.add(sol, sol.target)

    const camera = new THREE.PerspectiveCamera(35, 1, raio / 50, raio * 30)
    camera.position.copy(centro).add(new THREE.Vector3(1, 0.8, 1.3).normalize().multiplyScalar(raio * 3.9))
    const controles = new OrbitControls(camera, renderer.domElement)
    controles.target.copy(centro)
    controles.maxPolarAngle = Math.PI / 2 - 0.02
    const desenhar = () => renderer.render(cena, camera)
    controles.addEventListener('change', desenhar)

    const ajustar = () => {
      const l = caixa.clientWidth
      const a = caixa.clientHeight
      if (l === 0 || a === 0) return
      camera.aspect = l / a
      camera.updateProjectionMatrix()
      renderer.setSize(l, a)
      desenhar()
    }
    controles.update()
    const observador = new ResizeObserver(ajustar)
    observador.observe(caixa)
    ajustar()

    return () => {
      observador.disconnect()
      controles.dispose()
      descartar.forEach((d) => d.dispose())
      renderer.domElement.remove()
    }
  }, [volumes])

  if (falhou) return <p className="secundario prancha-aviso">Este navegador não mostra desenhos em 3D.</p>
  return (
    <figure className="volumes">
      <div ref={ref} className="volumes-cena" role="img" aria-label={`Estudo de volume com ${volumes.length} volumes`} />
      <figcaption className="secundario">Arraste para girar. Medidas em metros.</figcaption>
    </figure>
  )
}
