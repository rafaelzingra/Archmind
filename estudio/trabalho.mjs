// Regras do trabalho de um agente, sem rede nem processo, para dar para testar.

/** Nome de arquivo que vale no Windows e não se repete na pasta. */
export function nomeSeguro(nome, usados) {
  let limpo = nome.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/[. ]+$/, '') || 'arquivo'
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(limpo)) limpo = `_${limpo}`
  const ponto = limpo.lastIndexOf('.')
  const [base, ext] = ponto > 0 ? [limpo.slice(0, ponto), limpo.slice(ponto)] : [limpo, '']
  let final = limpo
  for (let i = 2; usados.has(final.toLowerCase()); i++) final = `${base} (${i})${ext}`
  usados.add(final.toLowerCase())
  return final
}

const SITUACAO = { APROVADO: 'aprovada por ela', PRONTO: 'ainda não conferida por ela', PARADO: 'ainda não conferida por ela' }

/** Entregas dos outros trabalhos do projeto, como arquivos da pasta entregas/, com o desenho também em SVG. */
export function prepararEntregas(entregas) {
  return entregas.map((e, i) => {
    const base = `${String(i + 1).padStart(2, '0')}-${e.agente}`
    const { desenho, achados, cena, ...resto } = e.resultado
    const resultado = { ...resto }
    if (e.escolha) {
      resultado.escolha = e.escolha
      const p = (resto.propostas ?? []).find((x) => x.id === e.escolha)
      if (p) resultado.propostaEscolhida = p
    }
    if (desenho) resultado.desenho = { arquivo: `${base}.svg`, legenda: desenho.legenda }
    if (achados) resultado.achados = achados.map((a) => ({ ...a, decisaoDela: e.decisoes?.[a.n] ?? null }))
    const arquivos = [{ nome: `${base}.json`, conteudo: JSON.stringify(resultado, null, 1) }]
    if (desenho) arquivos.push({ nome: `${base}.svg`, conteudo: desenho.svg })
    if (cena) {
      resultado.cena = { arquivo: `${base}.cena.js` }
      arquivos[0].conteudo = JSON.stringify(resultado, null, 1)
      arquivos.push({ nome: `${base}.cena.js`, conteudo: cena.codigo })
      ;(cena.fotos ?? []).forEach((f, n) =>
        arquivos.push({ nome: `${base}-foto-${String(n + 1).padStart(2, '0')}.jpg`, conteudo: Buffer.from(f.jpeg, 'base64'), foto: f.nome }),
      )
    }
    const situacao0 = e.escolha ? `, proposta escolhida por ela: ${e.escolha}` : ''
    const situacao = SITUACAO[e.estado] ?? `devolvida, sendo refeita. Ela pediu: ${umaLinha(e.comentario)}`
    const linha = `- ${arquivos.map((a) => (a.foto ? `${a.nome} (${umaLinha(a.foto)})` : a.nome)).join(' e ')}: ${e.agenteNome}, pedida em ${e.criadoEm.slice(0, 10)}, ${situacao}${situacao0}. Pedido: ${umaLinha(e.pedido)}`
    return { arquivos, linha }
  })
}

const umaLinha = (s) => {
  const limpo = String(s ?? '').replace(/\s+/g, ' ').trim()
  return limpo.length > 300 ? `${limpo.slice(0, 300)}...` : limpo
}

const FRASE_FASE = {
  propostas: 'Ela confirmou o ambiente atual: entregue agora as duas propostas, sobre o 3D confirmado (fase "propostas").',
  atual: 'Corrija o ambiente atual e entregue de novo, ainda na fase "atual".',
  devolvidaPropostas: 'Ela devolveu as propostas: entregue de novo as duas propostas, com o comentário aplicado (fase "propostas").',
}

const NUMEROS = [
  ['visualizacoes', 'visualizações'],
  ['seguidores', 'seguidores'],
  ['interacoes', 'interações'],
  ['visitasPerfil', 'visitas ao perfil'],
]

const FORMATO = { VIDEO: 'vídeo', CARROSSEL: 'carrossel', FOTO: 'foto' }

/** O que o agente de Instagram lê do escritório: projetos sem nome, números informados à mão e roteiros que ela já tem. O `proibidos` não entra aqui. */
export function secaoDoEscritorio(e) {
  const linhas = ['## Projetos do escritório (sem nome de projeto nem de cliente)', '']
  if ((e.projetos ?? []).length === 0) linhas.push('Nenhum projeto cadastrado.')
  for (const p of e.projetos ?? []) {
    linhas.push(`- ${p.rotulo}: etapa ${p.etapa}, ${p.areaM2 == null ? 'área a definir' : `${p.areaM2} m²`}`)
    for (const x of p.entregas ?? []) linhas.push(`  - ${x.agente}: ${umaLinha(x.resumo)}${x.observacao ? ` (observação: ${umaLinha(x.observacao)})` : ''}`)
  }
  const ig = e.instagram ?? {}
  linhas.push('', '## Números informados por ela (Instagram)', '')
  const semanas = ig.semanas ?? []
  const pubs = ig.publicacoes ?? []
  if (semanas.length === 0 && pubs.length === 0) linhas.push('Nenhum número informado: não cite desempenho e diga isso na `observacao`.')
  for (const s of semanas) {
    const dados = NUMEROS.filter(([k]) => s[k] != null).map(([k, nome]) => `${s[k]} ${nome}`)
    linhas.push(`- Semana de ${s.inicio} a ${s.fim}: ${dados.join(', ')}`)
  }
  for (const p of pubs) linhas.push(`- Publicação "${p.titulo}" (${FORMATO[p.formato] ?? p.formato}, ${p.publicadaEm}): ${p.visualizacoes} visualizações`)
  linhas.push('', '## Roteiros que ela já tem (não repita)', '')
  if ((ig.roteiros ?? []).length === 0) linhas.push('Nenhum roteiro ainda.')
  for (const r of ig.roteiros ?? []) linhas.push(`- ${r.titulo} (${r.formato})`)
  return linhas
}

export function montarPedido(t, arquivos, entregas = []) {
  const linhas = [
    '# Pedido da arquiteta',
    '',
    t.pedido,
    '',
    ...(t.projeto
      ? [
          '## Projeto',
          '',
          `- Nome: ${t.projeto.nome}`,
          `- Etapa: ${t.projeto.etapa}`,
          `- Área: ${t.projeto.areaM2 == null ? "a definir" : `${t.projeto.areaM2} m²`}`,
          `- Prazo: ${t.projeto.prazo ?? "sem prazo definido"}`,
          '',
        ]
      : [...secaoDoEscritorio(t.escritorio ?? {}), '']),
    ...(t.agente === 'projeto-executivo'
      ? [
          '## O que entregar',
          '',
          '- `resultado.json`, sempre.',
          '- `cena.js`, se o trabalho tiver 3D (o `cena.md` ensina).',
          '- `caderno.html`: o caderno executivo em PDF, uma prancha por página (o `caderno.md` ensina). O programa gera o PDF e devolve as páginas em imagem para você conferir.',
          '',
        ]
      : []),
    ...(t.projeto
      ? [
          '## Arquivos em recebido/',
          '',
          ...(arquivos.length > 0 ? arquivos.map((a) => `- ${a.local} (versão ${a.numero})`) : ['Nenhum arquivo no projeto.']),
          '',
          '## Entregas dos agentes neste projeto, em entregas/',
          '',
          ...(entregas.length > 0 ? entregas.map((e) => e.linha) : ['Nenhuma entrega ainda.']),
        ]
      : []),
  ]
  if (t.fasePedida === 'propostas') linhas.push('', '## Fase', '', FRASE_FASE.propostas)
  else if (t.comentario && t.anterior?.fase === 'atual') linhas.push('', '## Fase', '', FRASE_FASE.atual)
  else if (t.comentario && t.anterior?.fase === 'propostas') linhas.push('', '## Fase', '', FRASE_FASE.devolvidaPropostas)
  if (t.comentario || t.fasePedida) {
    linhas.push('', `## Rodada ${t.rodada}: ${t.comentario ? 'o que ela pediu para mudar' : 'ela confirmou o ambiente atual'}`)
    if (t.comentario) linhas.push('', t.comentario)
    const { cena, ...anterior } = t.anterior ?? {}
    if (cena) linhas.push('', 'O 3D da entrega anterior já está em `cena.js`. ' + (t.comentario ? 'Mude nele só o que ela pediu.' : 'Mantenha o ambiente atual como uma versão "atual" e acrescente as propostas.'))
    linhas.push('', '## Entrega anterior', '', '```json', JSON.stringify(anterior, null, 1), '```')
  }
  return linhas.join('\n') + '\n'
}

/** O que a tela mostra embaixo de "Em andamento", tirado do que o agente está fazendo. */
export function passoDoEvento(evento) {
  if (evento.type !== 'assistant') return null
  const uso = (evento.message?.content ?? []).filter((c) => c.type === 'tool_use').at(-1)
  if (!uso) return null
  const caminho = String(uso.input?.file_path ?? '')
  const nome = caminho.split(/[\\/]/).at(-1)
  if (uso.name === 'Read' && /[\\/]recebido[\\/]/.test(caminho)) return `Lendo ${nome}`.slice(0, 120)
  if (uso.name === 'Read' && /[\\/]entregas[\\/]/.test(caminho)) return 'Lendo o que os outros agentes fizeram'
  if (uso.name === 'Read' && /[\\/]fotos[\\/]/.test(caminho)) return 'Conferindo o 3D'
  if ((uso.name === 'Write' || uso.name === 'Edit') && nome === 'cena.js') return 'Montando o 3D'
  if ((uso.name === 'Write' || uso.name === 'Edit') && nome === 'caderno.html') return 'Montando o caderno'
  if (uso.name === 'Read' && /[\\/]caderno-paginas[\\/]/.test(caminho)) return 'Conferindo o caderno'
  if (uso.name === 'WebSearch') return 'Pesquisando referências'
  if ((uso.name === 'Write' || uso.name === 'Edit') && nome === 'resultado.json') return 'Preparando a entrega'
  return null
}

const texto = (v, max) => typeof v === 'string' && v.trim() !== '' && v.length <= max
const numero = (v) => typeof v === 'number' && Number.isFinite(v)
const lista = (v, max) => Array.isArray(v) && v.length <= max

const TEXTO_DE_ROTEIRO = [
  [(r) => r.titulo, 120, 'titulo'],
  [(r) => r.formato, 60, 'formato'],
  [(r) => r.motivo, 500, 'motivo'],
]

const semAcento = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Todo texto livre da entrega do agente de Instagram. */
function textosDoInstagram(r) {
  const t = [r.resumo, r.observacao]
  for (const ro of Array.isArray(r.roteiros) ? r.roteiros : []) {
    t.push(ro?.titulo, ro?.formato, ro?.motivo)
    for (const c of Array.isArray(ro?.cenas) ? ro.cenas : []) t.push(c?.quando, c?.texto)
  }
  return t.filter((x) => typeof x === 'string')
}

/** Dado de cliente no texto: nome de projeto ou de cliente, valor em reais, e-mail ou telefone. Devolve frases de erro. */
export function dadosProibidos(textos, proibidos = []) {
  const erros = []
  const nomes = proibidos.map((n) => String(n).trim()).filter(Boolean)
  for (const t of textos) {
    const limpo = semAcento(t)
    for (const n of nomes) {
      if (new RegExp(`(?<![\\p{L}\\p{N}])${escapar(semAcento(n))}(?![\\p{L}\\p{N}])`, 'u').test(limpo)) erros.push(`O texto cita "${n}", que é nome de projeto ou de cliente. Tire o nome e fale só do tipo e da solução.`)
    }
    if (t.includes('R$')) erros.push('O texto cita valor em reais ("R$"). Tire o valor.')
    if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(t)) erros.push('O texto tem um e-mail. Tire.')
    if (/(?<!\d)(?:\+?55\s?)?\(?\d{2}\)?[\s.-]?9?\d{4}[\s.-]?\d{4}(?!\d)/.test(t)) erros.push('O texto tem um telefone. Tire.')
  }
  return [...new Set(erros)]
}

/** Erros em frases que o próprio agente entende e corrige. `regras`: { agente, proibidos, semNumeros }. */
export function verificar(r, { agente, proibidos = [], semNumeros = false } = {}) {
  if (r === null || typeof r !== 'object' || Array.isArray(r)) return ['O resultado precisa ser um objeto.']
  const erros = []
  const exigir = (ok, frase) => ok || erros.push(frase)
  exigir(texto(r.resumo, 600), '`resumo` precisa ser um texto de até 400 caracteres.')
  if (r.observacao != null) exigir(texto(r.observacao, 3000), '`observacao` precisa ser um texto.')
  if (r.secoes != null)
    exigir(
      lista(r.secoes, 40) && r.secoes.every((s) => texto(s?.titulo, 200) && texto(s?.texto, 20000)),
      '`secoes` precisa ser uma lista de {"titulo", "texto"}, sem textos vazios.',
    )
  if (r.tabelas != null)
    exigir(
      lista(r.tabelas, 20) &&
        r.tabelas.every(
          (t) =>
            texto(t?.titulo, 200) &&
            lista(t.colunas, 12) &&
            t.colunas.length > 0 &&
            t.colunas.every((c) => typeof c === 'string') &&
            lista(t.linhas, 500) &&
            t.linhas.every((l) => Array.isArray(l) && l.length === t.colunas.length && l.every((c) => typeof c === 'string')),
        ),
      '`tabelas` precisa ser uma lista de {"titulo", "colunas", "linhas"}, com todas as células em texto e uma célula por coluna em cada linha.',
    )
  if (r.desenho != null)
    exigir(
      typeof r.desenho.svg === 'string' &&
        /^\s*<svg[^>]*viewBox/i.test(r.desenho.svg) &&
        r.desenho.svg.includes('http://www.w3.org/2000/svg') &&
        r.desenho.svg.length <= 300_000 &&
        texto(r.desenho.legenda, 300),
      '`desenho` precisa ter `legenda` e um `svg` que começa com <svg, com viewBox e xmlns.',
    )
  if (r.volumes != null)
    exigir(
      lista(r.volumes, 300) &&
        r.volumes.every(
          (v) =>
            texto(v?.nome, 100) &&
            ['x', 'y', 'z'].every((k) => numero(v[k])) &&
            ['largura', 'profundidade', 'altura'].every((k) => numero(v[k]) && v[k] > 0) &&
            /^#[0-9a-f]{6}$/i.test(v.cor),
        ),
      '`volumes` precisa ter nome, x, y, z, largura, profundidade e altura em números (medidas maiores que zero) e cor como #C9A27A.',
    )
  if (r.achados != null)
    exigir(
      lista(r.achados, 20) &&
        r.achados.every(
          (a) =>
            texto(a?.titulo, 150) &&
            texto(a.texto, 2000) &&
            typeof a.arquivo === 'string' &&
            Number.isInteger(a.pagina) &&
            a.pagina >= 1 &&
            [a.x, a.y].every((n) => numero(n) && n >= 0 && n <= 100),
        ),
      '`achados` precisa ter no máximo 20 itens com titulo (até 150 caracteres), texto, arquivo, pagina (inteiro a partir de 1) e x e y de 0 a 100.',
    )
  if (r.fase != null) exigir(r.fase === 'atual' || r.fase === 'propostas', '`fase` precisa ser "atual" ou "propostas".')
  if (r.fase === 'propostas') {
    const ids = (r.propostas ?? []).map((p) => p?.id)
    exigir(
      lista(r.propostas, 2) &&
        r.propostas.length === 2 &&
        r.propostas.every(
          (p) =>
            typeof p?.id === 'string' &&
            /^[a-z0-9_-]+$/.test(p.id) &&
            p.id !== 'atual' &&
            texto(p.nome, 60) &&
            ['ideia', 'porque', 'ganha', 'perde'].every((k) => texto(p[k], 1500)),
        ) &&
        ids[0] !== ids[1],
      '`propostas` precisa ter exatamente 2 itens {"id", "nome", "ideia", "porque", "ganha", "perde"}: id minúsculo, sem espaço, diferente de "atual" e do outro; nome até 60 caracteres e textos até 1500.',
    )
  } else if (r.propostas != null) erros.push('`propostas` só existe na fase "propostas".')
  if (r.perguntas != null) exigir(lista(r.perguntas, 10) && r.perguntas.every((p) => texto(p, 500)), '`perguntas` precisa ser uma lista de textos.')
  if (agente === 'instagram' || r.roteiros != null) {
    exigir(
      Array.isArray(r.roteiros) && r.roteiros.length === 3,
      '`roteiros` precisa ter exatamente 3 itens {"titulo", "formato", "motivo", "cenas": [{"quando", "texto"}]}.',
    )
    if (Array.isArray(r.roteiros))
      exigir(
        r.roteiros.every(
          (x) =>
            TEXTO_DE_ROTEIRO.every(([ler, max]) => texto(ler(x ?? {}), max)) &&
            lista(x.cenas, 12) &&
            x.cenas.length >= 1 &&
            x.cenas.every((c) => texto(c?.quando, 40) && texto(c?.texto, 300)),
        ),
        'Cada roteiro precisa de `titulo` (até 120 caracteres), `formato` (até 60), `motivo` (até 500) e de 1 a 12 `cenas`, cada uma com `quando` (até 40) e `texto` (até 300).',
      )
  }
  if (agente === 'instagram' && semNumeros) exigir(texto(r.observacao, 3000), 'Ela não informou números: diga isso na `observacao` e não cite desempenho.')
  if (agente === 'instagram' || proibidos.length > 0) erros.push(...dadosProibidos(textosDoInstagram(r), proibidos))
  return erros
}

const CENA_MAXIMA = 400_000

/** O 3D vem em um arquivo à parte. Se ele monta mesmo, quem diz é o navegador (fotos.mjs). */
export function verificarCena(codigo) {
  if (codigo.length > CENA_MAXIMA) return ['`cena.js` passou de 400 mil caracteres. Use repetir() e funções para o que se repete.']
  if (!/export\s+default\s+(async\s+)?function/.test(codigo)) return ['`cena.js` precisa ter `export default function montar(k)`.']
  return []
}

/** A fase da entrega bate com o que foi pedido. `t`: { fasePedida, comentario, anterior }. */
export function verificarFase(r, t, temCena = true) {
  if (r === null || typeof r !== 'object') return []
  const erros = []
  if (r.fase != null && !temCena) erros.push('A entrega com `fase` precisa ter 3D: grave também o cena.js.')
  if (t.fasePedida === 'propostas') {
    if (r.fase !== 'propostas') erros.push('Ela confirmou o ambiente atual: a entrega precisa ser da fase "propostas", com as duas propostas.')
  } else if (t.comentario && t.anterior?.fase && r.fase !== t.anterior.fase) {
    erros.push(`Esta rodada continua na fase "${t.anterior.fase}": mantenha \`"fase": "${t.anterior.fase}"\` no resultado.json.`)
  }
  return erros
}

/** As propostas apontam para versões que existem no cena.js, e o "atual" não some. `versoes`: ids vindos do palco, ou nulo se não deu para conferir. */
export function verificarVersoes(r, versoes, t) {
  if (r === null || typeof r !== 'object' || !Array.isArray(versoes)) return []
  const erros = []
  if (r.fase === 'propostas') {
    for (const p of r.propostas ?? []) {
      if (!versoes.includes(p?.id)) erros.push(`A proposta "${p?.id}" não tem versão no 3D: a lista \`versoes\` do cena.js precisa ter um item com id "${p?.id}".`)
    }
    const eraAtual = t.anterior?.fase === 'atual' || t.anterior?.cena?.versoes?.includes('atual')
    if (eraAtual && !versoes.includes('atual')) erros.push('A versão "atual" precisa continuar na lista `versoes` do cena.js, ao lado das propostas.')
  }
  return erros
}

const MB = 1024 * 1024
export const FOTOS_MAXIMO_BYTES = 5 * MB

const emBase64 = (f) => Math.ceil(f.jpeg.length / 3) * 4

/**
 * Fotos que vão na entrega: por versão, as primeiras `vistas` vistas mais a noturna. Se passar de 5 MB, reduz as vistas
 * por versão (5, 4, 3, 2, 1), sempre com a primeira vista e a noturna. `fotos`: [{ nome, versao, noturna, jpeg: Buffer }].
 */
export function selecionarFotos(fotos, maximo = FOTOS_MAXIMO_BYTES) {
  const monta = (vistas) => {
    const contagem = new Map()
    const noite = new Set()
    return fotos.filter((f) => {
      const v = f.versao ?? null
      if (f.noturna) {
        if (noite.has(v)) return false
        noite.add(v)
        return true
      }
      const n = (contagem.get(v) ?? 0) + 1
      contagem.set(v, n)
      return n <= vistas
    })
  }
  let escolhidas = monta(5)
  for (let vistas = 5; vistas >= 1; vistas--) {
    escolhidas = monta(vistas)
    if (escolhidas.reduce((s, f) => s + emBase64(f), 0) <= maximo) break
  }
  return { fotos: escolhidas, bytes: escolhidas.reduce((s, f) => s + emBase64(f), 0) }
}

/** Só os campos conhecidos vão para o sistema, e cada achado aponta para a versão do arquivo que o agente leu. */
/** `cena`: { codigo, versoes, fotos: [{ nome, versao, jpeg em base64 }] }. `caderno`: { paginas, pranchas, total }, só do programa: o que o agente escrever em `caderno` é descartado. */
export function vincularArquivos(r, arquivos, cena = null, caderno = null) {
  const saida = {}
  if (cena) saida.cena = cena
  if (caderno) saida.caderno = caderno
  for (const k of ['fase', 'propostas', 'resumo', 'observacao', 'secoes', 'tabelas', 'desenho', 'volumes', 'perguntas', 'roteiros']) if (r[k] != null) saida[k] = r[k]
  if (r.achados != null) {
    saida.achados = r.achados.map((a, i) => {
      const nome = a.arquivo.split(/[\\/]/).at(-1).toLowerCase()
      const f = arquivos.find((x) => x.local.toLowerCase() === nome)
      return {
        n: i + 1,
        titulo: a.titulo,
        texto: a.texto,
        pagina: a.pagina,
        x: a.x,
        y: a.y,
        arquivo: f ? { id: f.id, numero: f.numero, nome: f.nome } : null,
      }
    })
  }
  return saida
}
