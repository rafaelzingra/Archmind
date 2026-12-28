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

export function montarPedido(t, arquivos) {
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
  ]
  if (t.comentario) {
    linhas.push('', `## Rodada ${t.rodada}: o que ela pediu para mudar`, '', t.comentario)
    linhas.push('', '## Entrega anterior', '', '```json', JSON.stringify(t.anterior ?? {}, null, 1), '```')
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

/** Só os campos conhecidos vão para o sistema, e cada achado aponta para a versão do arquivo que o agente leu. */
export function vincularArquivos(r, arquivos) {
  const saida = {}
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
