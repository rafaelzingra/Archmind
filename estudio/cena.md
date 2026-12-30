# Como escrever a `cena.js`

A cena é um ambiente de verdade: ela anda por dentro, abre portas e gavetas, troca dia e noite, liga as medidas e vê a maquete e a planta. O palco cuida de tudo isso (luz geral, sol, câmera, botões, sombras). Você escreve só o ambiente, em JavaScript com three.js.

```js
export const versoes = [{ id: 'atual', nome: 'Atual' }, { id: 'mata', nome: 'Mata' }] // opcional: botões para trocar. Nas propostas, uma versão por proposta (o id é o mesmo de `propostas` no resultado.json), mais a 'atual'
export const vistas = [ // a primeira é a que abre; altura dos olhos: 1.6
  { nome: 'Entrada', de: [3.4, 1.6, 2.8], para: [1, 1.1, 0.4] },
]
export default function montar(k) {
  const { THREE, caixa, barra, ambiente } = k // k.versao traz o id da versão escolhida
}
```

Sem `import`, sem rede, sem imagem de fora: textura se desenha com `k.textura`. O arquivo tem no máximo 400 mil caracteres.

## Medidas

Metros. `x` vai da esquerda para a direita, `y` é a altura e `z` vai da parede do **fundo** (0) para a da **frente**. Quem entra pela frente olha para `-z`. Declare as medidas em constantes no começo e derive o resto delas: nada de número solto repetido.

## O que o `k` oferece

`[a, b]` são limites, do menor para o maior. Quase toda forma aceita no fim `{ nome, pai }`. Dê `nome` a tudo: os avisos usam esse nome.

| Ambiente | |
|---|---|
| `ambiente({ largura, profundidade, altura, piso, teto, cor, rodape, paredes })` | Cômodo fechado. `paredes: { fundo, direita, frente, esquerda }`, cada uma `{ cor ou material, vaos }`. Sala que não é retângulo: `contorno: [[x, z], ...]` na ordem fundo, direita, frente, esquerda, e as paredes viram `P1`, `P2`... |
| vão | `{ tipo: 'janela' ou 'porta', de, ate, base, topo, folhas, cor, abre: 'esquerda' ou 'direita' }`. `de` e `ate` em `x` (fundo e frente) ou `z` (esquerda e direita). Sem `tipo`, é abertura livre. A janela vem com vidro e a porta já abre |
| `divisoria({ de: [x, z], ate: [x, z], espessura, altura, vaos, material })` | Parede interna |
| `forro.add(objeto)` | O que está preso no teto e some na maquete: rebaixo, trilho, moldura. O pendente inteiro (canopla, fio e cúpula) fica fora do forro, senão a cúpula flutua |

| Materiais | |
|---|---|
| `mat(cor, rugosidade, metal, extra)` | Pintura, laca, metal, plástico |
| `madeira(cor)` | Com veio, sempre no comprimento da peça |
| `placas(cor, { lado, comprimento, rejunte, rugosidade, mancha })` | Porcelanato, pedra, azulejo |
| `tecido(cor)`, `vidro(cor, opacidade)`, `aceso(cor, { dia, noite })` | Trama; vidro; o que brilha: fita de LED, tela, lâmpada |
| `textura(largura, altura, metros, (g, w, h, sorte) => ...)` | Qualquer desenho em canvas, repetido a cada `metros`. Use em `mat('#ffffff', 0.7, 0, { map })` |
| `tom(cor, claro)`, `sorte()` | Mesma cor mais clara ou escura (-1 a 1); número de 0 a 1, sempre igual |

| Formas | |
|---|---|
| `caixa([x0, x1], [y0, y1], [z0, z1], material, { raio })` | A peça básica. `raio` arredonda: estofado 0.04, tampo 0.003 |
| `barra([x, y, z], [x, y, z], raio, material)` | Pé, puxador, cabo. `raio` pode ser `[começo, fim]` |
| `torno([[raio, altura], ...], [x, y, z], material)` | Vaso, cúpula, cuba, base redonda |
| `tubo([[x, y, z], ...], raio, material)`, `recorte([[x, y], ...], espessura, material, { furos })` | Curva; chapa com contorno livre |
| `ripado([x0, x1], [y0, y1], [z0, z1], material, { ripa, vao, eixo: 'x' ou 'z' })` | Painel de ripas |
| `repetir(geometria, material, posicoes)` | A mesma peça muitas vezes, leve. Posição: `[x, y, z]` ou `{ em, giro, escala }` |
| `grupo([x, y, z], { giro })` | Monte o móvel em volta do zero e use `{ pai: grupo }` em cada peça |
| `malha(geometria, material, { pai, nome })` | Qualquer geometria do three.js |
| `planta([x, y, z], { altura, abertura, tipo: 'folhagem', 'palmeira' ou 'pendente', cor })` | Só as folhas, a partir da boca do vaso. O vaso é seu |

| Luz e uso | |
|---|---|
| `lampada([x, y, z], { cor, forca, alcance, para: [x, y, z], abertura, sombra })` | Com `para`, é foco. Fraca de dia, forte à noite. No máximo 10, e 2 com sombra |
| `sol([x, y, z])` | De onde ele vem. Sem isso, entra em diagonal pela maior janela. Use quando souber o norte |
| `abrir(objeto, (t) => ...)` | Porta e gaveta: `t` vai de 0 (fechada) a 1. Dobradiça: ponha a porta em um `grupo` no eixo e gire o grupo |
| `medida([x, y, z], [x, y, z], texto)` | Cota do botão Medidas. As do ambiente já vêm. Some no máximo oito, das que decidem o projeto, longe umas das outras |

Exemplo de gaveta que abre:

```js
const g = k.grupo([0, 0, 0], { nome: 'gaveta 1' })
k.caixa([0.62, 0.64], [0.3, 0.48], [1, 1.45], freijo, { pai: g, nome: 'frente da gaveta 1', raio: 0.002 })
k.barra([0.665, 0.42, 1.15], [0.665, 0.42, 1.3], 0.005, preto, { pai: g, nome: 'puxador' })
k.abrir(g, (t) => (g.position.x = t * 0.35))
```

## O que separa um bom 3D de caixas empilhadas

- **Móvel é feito de peças.** Tampo, laterais, portas com 3 mm de fresta, puxador, rodapé recuado, pés. Um armário nunca é uma caixa só.
- **Espessura real:** tampo 25 a 40 mm, MDF 15 ou 18 mm, vidro 6 a 10 mm.
- **Forma do objeto.** Cadeira tem assento, encosto inclinado, estrutura e pés. Estofado tem canto arredondado e almofadas. Luminária, vaso, cuba e torneira são redondos: `torno` e `tubo`.
- **Vida.** Livros de alturas diferentes, vaso, quadro, cortina com dobras, tapete, o que a pessoa usa no dia a dia. O que você supôs fica marcado na entrega.
- **Luz com função:** pendente sobre a mesa, fita sob a prateleira, foco no painel. A lâmpada precisa de uma peça `aceso` visível no mesmo lugar.
- **Cor da foto ou do material escolhido,** não cinza padrão. Poucos materiais, bem repetidos. Parede muito escura ou piso branco puro perdem o detalhe.
- **Nada flutua, atravessa ou encosta por acaso.** Duas faces no mesmo plano piscam: afaste 1 mm.
- **O texto e o 3D contam a mesma coisa.** Fita contínua é `aceso` comprido e quatro ou mais lâmpadas fracas em linha, não um foco.
- **Vistas que mostram o projeto:** 4 a 6, de dentro, na altura dos olhos, a 1,5 m ou mais do que interessa, sem móvel tapando a câmera. "Maquete" e "Planta" já vêm.

## Volume de uma casa ou prédio por fora

Não chame `ambiente`. Faça terreno, paredes com `divisoria`, lajes, telhado e esquadrias. Use vistas com `orbita: true` e uma ou duas na altura dos olhos.
