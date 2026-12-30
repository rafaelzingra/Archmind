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

const SITUACAO = { APROVADO: 'aprovada por ela', PRONTO: 'ainda não conferida por ela' }

/** Entregas dos outros trabalhos do projeto, como arquivos da pasta entregas/, com o desenho também em SVG. */
export function prepararEntregas(entregas) {
  return entregas.map((e, i) => {
    const base = `${String(i + 1).padStart(2, '0')}-${e.agente}`
    const { desenho, achados, cena, ...resto } = e.resultado
    const resultado = { ...resto }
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
    const situacao = SITUACAO[e.estado] ?? `devolvida, sendo refeita. Ela pediu: ${umaLinha(e.comentario)}`
    const linha = `- ${arquivos.map((a) => (a.foto ? `${a.nome} (${umaLinha(a.foto)})` : a.nome)).join(' e ')}: ${e.agenteNome}, pedida em ${e.criadoEm.slice(0, 10)}, ${situacao}. Pedido: ${umaLinha(e.pedido)}`
    return { arquivos, linha }
  })
}

const umaLinha = (s) => {
  const limpo = String(s ?? '').replace(/\s+/g, ' ').trim()
  return limpo.length > 300 ? `${limpo.slice(0, 300)}...` : limpo
}

export function montarPedido(t, arquivos, entregas = []) {
  const linhas = [
    '# Pedido da arquiteta',
    '',
    t.pedido,
    '',
    '## Projeto',
    '',
    `- Nome: ${t.projeto.nome}`,
    `- Etapa: ${t.projeto.etapa}`,
    `- Área: ${t.projeto.areaM2 == null ? "a definir" : `${t.projeto.areaM2} m²`}`,
    `- Prazo: ${t.projeto.prazo ?? "sem prazo definido"}`,
    '',
    '## Arquivos em recebido/',
    '',
    ...(arquivos.length > 0 ? arquivos.map((a) => `- ${a.local} (versão ${a.numero})`) : ['Nenhum arquivo no projeto.']),
    '',
    '## Entregas dos agentes neste projeto, em entregas/',
    '',
    ...(entregas.length > 0 ? entregas.map((e) => e.linha) : ['Nenhuma entrega ainda.']),
  ]
  if (t.comentario) {
    linhas.push('', `## Rodada ${t.rodada}: o que ela pediu para mudar`, '', t.comentario)
    const { cena, ...anterior } = t.anterior ?? {}
    if (cena) linhas.push('', 'O 3D da entrega anterior já está em `cena.js`. Mude nele só o que ela pediu.')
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
  if (uso.name === 'WebSearch') return 'Pesquisando referências'
  if ((uso.name === 'Write' || uso.name === 'Edit') && nome === 'resultado.json') return 'Preparando a entrega'
  return null
}

const texto = (v, max) => typeof v === 'string' && v.trim() !== '' && v.length <= max
const numero = (v) => typeof v === 'number' && Number.isFinite(v)
const lista = (v, max) => Array.isArray(v) && v.length <= max

/** Erros em frases que o próprio agente entende e corrige. */
export function verificar(r) {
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
  if (r.perguntas != null) exigir(lista(r.perguntas, 10) && r.perguntas.every((p) => texto(p, 500)), '`perguntas` precisa ser uma lista de textos.')
  return erros
}

const CENA_MAXIMA = 400_000

/** O 3D vem em um arquivo à parte. Se ele monta mesmo, quem diz é o navegador (fotos.mjs). */
export function verificarCena(codigo) {
  if (codigo.length > CENA_MAXIMA) return ['`cena.js` passou de 400 mil caracteres. Use repetir() e funções para o que se repete.']
  if (!/export\s+default\s+(async\s+)?function/.test(codigo)) return ['`cena.js` precisa ter `export default function montar(k)`.']
  return []
}

/** Só os campos conhecidos vão para o sistema, e cada achado aponta para a versão do arquivo que o agente leu. */
/** `cena`: { codigo, fotos: [{ nome, jpeg em base64 }] }. */
export function vincularArquivos(r, arquivos, cena = null) {
  const saida = {}
  if (cena) saida.cena = cena
  for (const k of ['resumo', 'observacao', 'secoes', 'tabelas', 'desenho', 'volumes', 'perguntas']) if (r[k] != null) saida[k] = r[k]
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
