// Tudo que o Estúdio abre neste computador (o Claude e os navegadores do 3D e do caderno) passa por aqui,
// para poder ser encerrado inteiro, com os processos que eles mesmos abriram, quando a arquiteta para o trabalho.
import { spawnSync } from 'node:child_process'

const windows = process.platform === 'win32'
const vivos = new Set()
// Depois de encerrarTudo, o que for aberto antes de liberar() já nasce condenado: fecha a corrida entre
// "o sistema disse que parou" e "o navegador acabou de abrir".
let parado = false

/** Chamado no começo de cada trabalho. */
export function liberar() {
  parado = false
}

/** Fora do Windows o processo nasce como líder de grupo, e o grupo inteiro sai de uma vez. */
export const grupo = windows ? {} : { detached: true }

export function registrar(processo) {
  vivos.add(processo)
  if (parado) encerrar(processo.pid)
  processo.once('exit', () => vivos.delete(processo))
  processo.once('close', () => vivos.delete(processo))
  return processo
}

/** Encerra o processo e toda a árvore de processos dele. */
export function encerrar(pid) {
  if (!pid) return
  if (windows) {
    spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' })
    return
  }
  try {
    process.kill(-pid, 'SIGKILL')
  } catch {
    try {
      process.kill(pid, 'SIGKILL')
    } catch {
      // já terminou
    }
  }
}

export function encerrarTudo() {
  parado = true
  for (const p of [...vivos]) {
    encerrar(p.pid)
    vivos.delete(p)
  }
}

export const abertos = () => vivos.size
