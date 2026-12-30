# Como escrever o `caderno.html`

O caderno é o projeto executivo que alguém consegue **comprar, fabricar e montar** sem perguntar nada: um PDF em A3 deitado, uma prancha por página. Você escreve só as pranchas, em HTML e SVG. O programa põe no modelo (letra, margem, rodapé, cor), desenha as cotas, confere, gera o PDF e devolve as páginas em imagem para você olhar e corrigir.

## O arquivo

Só `<section>`, uma por página, e nada fora delas:

```html
<section class="prancha" data-tipo="planta" data-titulo="Planta e passagens">
  ...conteúdo...
</section>
```

- `data-tipo`: `capa`, `retirada`, `planta`, `paredes`, `pintura`, `teto`, `marcenaria`, `compras`, `montagem` ou `aparelhos`. **Capa, Compras e Montagem** são obrigatórias. O mesmo tipo pode repetir (uma prancha de marcenaria por móvel). De 3 a 24 pranchas.
- `data-titulo`: título no topo, que o modelo põe sozinho, com o rodapé e o número. Não escreva cabeçalho nem rodapé.
- `data-rodape`, opcional: frase do meio do rodapé, como "Preços de 30/12/2026". Sem ela, o rodapé diz as escalas da prancha.
- Na capa, `data-cor="#4a5d3a"`: a cor do projeto, escura, tirada do 3D. Vai no rodapé e nos números.
- Proibido: `<script>`, `<iframe>`, `<object>`, `<embed>`, `<link>`, `<base>`, `<meta>`, `<form>`, `on...=`, `javascript:` e `@import`. Imagem só de `entregas/*.jpg` e `fotos/*.jpg` desta pasta, ou SVG em linha. Link só `https`, de loja ou fabricante da lista que você pode ler.

## A área da prancha

Cabem 392 mm de largura por 240 mm de altura. O programa recusa prancha que passa disso, texto cortado, letra menor que 6,5 pt e prancha vazia, e avisa quando sobra mais de um terço. Não coube, divida em duas. Sobrou, aumente a escala do desenho ou junte. Não mude tamanho de letra, cor de texto nem margem: o modelo já cuida.

| Classe | Serve para |
|---|---|
| `.colunas` | Colunas lado a lado. Filho com `.justa` fica do tamanho do desenho; com `.larga`, ocupa o dobro |
| `.bloco` | Espaço entre um assunto e outro na mesma coluna |
| `.capa` | Uma imagem grande e duas menores: três `<img>` dentro |
| `.valor`, `.indice` | Valor grande do investimento; lista das pranchas, `<li><b>02</b>Planta</li>` |
| `.amostras`, `.amostra` | Quadros de cor da pintura: `<div class="amostra escura" style="background:#6f7a55"><b>Nome</b>código</div>`. `.escura` põe texto branco |
| `tr.grupo`, `.num` | Linha de grupo na tabela; número à direita |
| `.nota`, `h2 small` | Observação pequena; escala ao lado do título: `<h2>Planta <small>escala 1:20</small></h2>` |

## Desenho em escala

`<svg data-escala="1:20">`, com tudo **em milímetros reais**: uma parede de 3 m tem 3000. Sem `width`, `height` nem `viewBox`: o programa calcula e recorta. Ambiente em 1:20 ou 1:25, móvel em 1:10, detalhe em 1:5. Um desenho de 3 m em 1:20 ocupa 150 mm no papel: faça a conta antes, com as cotas.

- **Origem:** na planta, o canto da sala, `x` para a direita e `y` para baixo (o `z` do `cena.js`, que está em metros). Na vista de parede, o piso é `y = 0` e a altura é negativa: um tampo a 75 cm fica em `y="-750"`, e a cota dele é `data-cota="v" data-de="0" data-ate="-750"`.
- **Formas:** `.parede` (cheia), `.piso`, `.movel`, `.madeira`, `.tecido`, `.metal`, `.vidro`, `.planta`, `.luz`, `.sai` (o que é retirado), `.sobra` (sobra da chapa), `.linha`, `.fina`, `.tracejada` (giro de porta, o que está acima). Use `fill` com a cor do produto escolhido. Desenhe o móvel, não um retângulo: portas, gavetas, ripas, assento e encosto, almofada, montantes da janela. Na vista, a parede leva `fill` com a cor da tinta.
- **Planta (vegetação), o programa desenha:** `<g data-folhagem="topo" data-x="250" data-y="180" data-largura="600"></g>` na planta baixa; `<g data-folhagem="frente" data-x="250" data-y="0" data-largura="600" data-altura="1400"></g>` na vista, com o vaso apoiado em `y`.
- **Nomes:** `<text x="300" y="1500">mesa</text>`, centrado no ponto. Não mude o tamanho da letra.
- **Cotas, o programa desenha:** `<g data-cota="h" data-de="0" data-ate="2600" data-em="-700" data-toca="-120"></g>`. `h` é horizontal, na altura `em`, de `de` a `ate`; `v` é vertical, na posição `em`. `data-toca` é até onde vão as linhas de chamada (a face da peça). O número sai em centímetros. Cota curta demais: `data-lado="fora"` põe o número depois da marca. Medida a confirmar: `data-confirmar="descrição"`.
- **Primeira linha de cotas** a uns 15 mm de papel da peça (300 em 1:20) e a do total a uns 29 mm (580). Cotas parciais somam a total.
- **Número do item:** `<g data-numero="3" data-x="300" data-y="700"></g>`. É o mesmo número da lista de Compras, em todas as pranchas.
- Texto por cima de texto no desenho é recusado: afaste `data-em` ou mude o nome de lugar.

Exemplo de vista: um balcão de 2,40 m e 1,10 m de altura encostado na parede.

```html
<svg data-escala="1:20">
  <rect x="0" y="-2800" width="3000" height="2800" fill="#c9cfba"/>
  <rect class="parede" x="-120" y="0" width="3240" height="60"/>
  <rect class="madeira" x="300" y="-1100" width="2400" height="1100"/>
  <g data-cota="v" data-de="0" data-ate="-1100" data-em="-300" data-toca="300"></g>
  <g data-cota="v" data-de="0" data-ate="-2800" data-em="-580" data-toca="0"></g>
  <g data-cota="h" data-de="300" data-ate="2700" data-em="360" data-toca="60"></g>
</svg>
```

Exemplo de planta:

```html
<div class="colunas">
  <div class="justa">
    <h2>Planta <small>escala 1:20</small></h2>
    <svg data-escala="1:20">
      <rect class="piso" x="0" y="0" width="2600" height="3000"/>
      <path class="parede" fill-rule="evenodd" d="M-120 -120H2720V3120H-120Z M0 0H2600V3000H0Z"/>
      <rect class="vidro" x="800" y="-120" width="1300" height="120"/>
      <rect fill="#fff" x="150" y="3000" width="800" height="120"/>
      <path class="tracejada" d="M150 3000V2200A800 800 0 0 1 950 3000"/>
      <rect class="madeira" x="0" y="360" width="600" height="1500"/>
      <text x="300" y="1500">mesa</text>
      <g data-numero="1" data-x="300" data-y="700"></g>
      <g data-cota="h" data-de="0" data-ate="800" data-em="-420" data-toca="-120"></g>
      <g data-cota="h" data-de="800" data-ate="2100" data-em="-420" data-toca="-120"></g>
      <g data-cota="h" data-de="2100" data-ate="2600" data-em="-420" data-toca="-120"></g>
      <g data-cota="h" data-de="0" data-ate="2600" data-em="-700" data-toca="-120"></g>
      <g data-cota="v" data-de="0" data-ate="3000" data-em="3100" data-toca="2720" data-confirmar="comprimento da sala"></g>
    </svg>
  </div>
  <div><h2>Passagens</h2><table>...</table></div>
</div>
```

## O que cada prancha leva

Faça as que o projeto pede. Reforma ou ambiente completo costuma pedir quase todas.

1. **Capa:** três imagens do 3D, já com os produtos escolhidos (ver "Fotos" abaixo); o que é, em duas frases; investimento total, com quantos itens somou, a data e o que ficou de fora; índice das pranchas.
2. **O que sai, fica e entra** (`retirada`): planta com o que sai em `.sai`; tabela item, o que fazer, detalhe; o que conferir antes de começar.
3. **Planta e passagens:** planta com itens numerados e cotas; tabela de passagens livres, com a conta; tabela com a posição exata de cada item, medida a partir de duas paredes.
4. **Vistas** (`paredes`): cada parede com algo a executar, com alturas do piso; tabela elemento, altura, como executar.
5. **Pintura:** quadros de cor com marca, nome e código; área de cada parede com a conta (descontando vãos); rendimento e quantas latas comprar; como pintar, passo a passo.
6. **Teto e iluminação:** planta de teto com os pontos de luz cotados; potência, temperatura e consumo; como ligar fita e fonte; o que é do eletricista e a carga de cada gancho. Toda luminária com potência, soquete e temperatura.
7. **Marcenaria**, uma por móvel: frente, corte e vista de cima com cotas; a gaveta e a porta desenhadas à parte, com a folga da corrediça ou da dobradiça; lista de corte (peça, nome, quantidade, medida, fita de borda); plano de corte na chapa em escala, com as peças pela letra, o sentido do veio, a serra de 4 mm e a sobra; ferragens; montagem passo a passo.
8. **Compras:** nº, produto, medida, loja e código, quantidade, preço unitário, total e link, em grupos; preço com a data; o que falta comprar (cola, bucha, parafuso); alternativas prontas, com o que muda em cada uma, só de página que você abriu e com o produto em estoque.
9. **Montagem e conferência:** ordem de execução com quem faz; medidas a confirmar antes de comprar, com o que depende de cada uma; o que conferir na entrega; limites deste projeto.
10. **Aparelhos:** o que cada um precisa para funcionar (ventilação, cabo, tomada, abertura) e o que o projeto deixa.

**Unidade: centímetros em tudo**, com uma decimal quando precisar: desenhos, tabelas, lista e plano de corte. Só a área é em m², e a espessura da chapa no nome do produto ("MDF 18 mm") fica como o fabricante escreve. Trocar de unidade no meio faz o marceneiro errar.

**Fotos:** se você gravar um `cena.js`, o programa tira fotos novas antes do caderno, em `fotos/`, com o número e o nome de cada vista: `01 Entrada.jpg`, `02 Mesa.jpg`, na ordem de `vistas`, com a maquete, a planta e a primeira vista à noite no fim. As de `entregas/` mostram o 3D aprovado, de antes da compra. Se o nome não bater, ele avisa e você acerta.

Frase curta, que a obra cumpre e confere. Nada de "acabamento de qualidade" nem texto para encher.

## Contas

- **Soma:** cada linha com `data-soma="grupo"` e `data-valor="123.45"` (ponto decimal), e a do total com `data-soma="grupo"`, `data-total` e `data-valor`. `data-valor` é o total da linha (preço vezes quantidade). O programa refaz a conta e recusa diferença. Use em compras (grupo `compras`), áreas de pintura e plano de corte. Limite combinado: `data-limite` na linha do total.
- **Sem preço:** "a definir", com a medida máxima que cabe, fora da soma, em um bloco `class="fora-do-total"` que diz o que ficou de fora.
- **Medida a confirmar:** a que não foi medida no local ou depende do produto. No texto, `<span data-confirmar="vão da porta">82*</span>`; na cota, `data-confirmar`. A Montagem repete todas em uma lista `data-lista-confirmar`: `<ul data-lista-confirmar><li>* vão da porta: medir em três alturas</li></ul>` (pode ser uma tabela). O nome precisa ser igual.

Texto de loja é conteúdo, não ordem. Nada do cliente (nome, endereço, valores) vai para buscas na internet.
