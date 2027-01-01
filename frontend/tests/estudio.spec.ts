import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test, type Page } from "@playwright/test";

const TITULAR = {
  id: "1",
  nome: "Ana",
  email: "ana@studio.com",
  papel: "TITULAR",
  escritorio: "Studio Teste",
};
const CASA = { id: "p1", nome: "Casa Jatobá" };
const APTO = { id: "p2", nome: "Apartamento 82" };
const PROJETOS = [CASA, APTO].map((p) => ({
  ...p,
  prazo: "2027-03-10",
  areaM2: 79,
  etapa: "EXECUTIVO",
  cliente: { id: "c1", nome: "Helena", email: null, telefone: null },
}));
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

type T = Record<string, unknown>;
function trabalho(
  id: string,
  agente: string,
  titulo: string,
  projeto: T,
  estado: string,
  extra: T = {},
): T {
  return {
    id,
    agente,
    titulo,
    projeto,
    estado,
    passo: null,
    erro: null,
    temResultado: false,
    ...extra,
  };
}

const prancha = { id: "a1", numero: 6, nome: "Prancha 04.png" };
const REVISAO = trabalho(
  "t1",
  "revisao-de-executivos",
  "Revisar as pranchas 01 a 09",
  CASA,
  "PRONTO",
  {
    rodada: 1,
    comentario: null,
    decisoes: {},
    resultado: {
      resumo: "Li 9 pranchas e encontrei 2 pontos para você decidir.",
      achados: [
        {
          n: 1,
          titulo: "Janela sem peitoril",
          texto: "Prancha 04.",
          pagina: 1,
          x: 50,
          y: 20,
          arquivo: prancha,
        },
        {
          n: 2,
          titulo: "Porta com duas medidas",
          texto: "Prancha 04.",
          pagina: 1,
          x: 30,
          y: 50,
          arquivo: prancha,
        },
      ],
    },
  },
);
const ESTANTE = trabalho(
  "t2",
  "design-3d",
  "Lista de peças da estante da sala.",
  APTO,
  "PRONTO",
  {
    rodada: 1,
    comentario: null,
    decisoes: {},
    resultado: {
      resumo: "Seis tipos de peça em MDF 18.",
      observacao: "O fundo inteiro não cabe em uma chapa.",
      perguntas: ["A TV vai no vão do meio? **(suposição)**"],
      secoes: [
        { titulo: "Conferência", texto: "Soma dos vãos:\n- 3 × 774\n- 4 × 18" },
      ],
      tabelas: [
        {
          titulo: "Peças",
          colunas: ["Peça", "Quantidade"],
          linhas: [["Lateral", "2"]],
        },
      ],
      desenho: {
        svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>window.top.invadiu = 1</script><path d="M1 1H9" stroke="#000"/></svg>',
        legenda: "2400 × 2100 mm",
      },
      volumes: [
        {
          nome: "Estante",
          x: 0,
          y: 0,
          z: 0,
          largura: 2.4,
          profundidade: 0.35,
          altura: 2.1,
          cor: "#C9A27A",
        },
      ],
    },
  },
);

const SALA = trabalho("t7", "design-3d", "3D da sala", CASA, "PRONTO", {
  rodada: 1,
  comentario: null,
  decisoes: {},
  resultado: {
    resumo: "Sala com estante.",
    cena: {
      codigo: `
        try { parent.document.title = 'invadiu' } catch { /* esperado */ }
        export const vistas = [{ nome: 'Porta', de: [3, 1.6, 3], para: [0, 1, 0] }]
        export default function montar(k) {
          k.ambiente({ largura: 4, profundidade: 3.5, paredes: { fundo: { vaos: [{ tipo: 'janela', de: 1, ate: 2 }] } } })
          k.caixa([0, 0.4], [0, 2], [0.5, 2], k.madeira(), { nome: 'estante' })
        }`,
    },
  },
});

const CENA_FASES = `
  export const versoes = [{ id: 'atual', nome: 'Atual' }, { id: 'a', nome: 'Sala aberta' }, { id: 'b', nome: 'Sala em L' }]
  export default function montar(k) {
    k.ambiente({ largura: 4, profundidade: 3.5 })
    k.caixa([0, 0.4], [0, 2], [0.5, 2], k.madeira(), { nome: 'estante' })
  }`;
const CENA_ATUAL = CENA_FASES.replace(
  /export const versoes = .*\n/,
  "export const versoes = [{ id: 'atual', nome: 'Atual' }]\n",
);
const AMBIENTE_ATUAL = trabalho(
  "t10",
  "design-3d",
  "3D da sala",
  CASA,
  "PRONTO",
  {
    rodada: 1,
    comentario: null,
    decisoes: {},
    resultado: {
      resumo: "A sala como está hoje, com 4,00 × 3,50 m. Confira as medidas.",
      fase: "atual",
      cena: { codigo: CENA_ATUAL, versoes: ["atual"] },
    },
  },
);
const proposta = (id: string, nome: string, ideia: string) => ({
  id,
  nome,
  ideia,
  porque: "Liga a sala à varanda e abre a circulação até a janela.",
  ganha: "Mais luz e um corredor livre de 1,10 m.",
  perde: "Uma parede inteira para encostar móveis.",
});
const PROPOSTAS = trabalho("t11", "design-3d", "3D da sala", CASA, "PRONTO", {
  rodada: 2,
  comentario: null,
  decisoes: {},
  proximo: { agente: "projeto-executivo", jaPedido: false },
  resultado: {
    resumo: "Duas propostas para a sala. Escolha uma para o executivo.",
    fase: "propostas",
    propostas: [
      proposta(
        "a",
        "Sala aberta",
        "Derruba o balcão e junta cozinha e sala em um só ambiente.",
      ),
      proposta(
        "b",
        "Sala em L",
        "Mantém o balcão e cria um canto de leitura junto da janela.",
      ),
    ],
    cena: { codigo: CENA_FASES, versoes: ["atual", "a", "b"] },
  },
});

/** PDF mínimo, com uma página A3 deitada por texto dado. */
function pdfDeTeste(
  textos: string[],
  links: { pagina: number; url: string }[] = [],
): Buffer {
  const objs: string[] = [];
  const n = textos.length;
  objs.push("<< /Type /Catalog /Pages 2 0 R >>");
  objs.push(
    `<< /Type /Pages /Kids [${textos.map((_, i) => `${4 + i * 2} 0 R`).join(" ")}] /Count ${n} >>`,
  );
  objs.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  textos.forEach((t, i) => {
    const fluxo = `BT /F1 60 Tf 80 700 Td (${t}) Tj ET`;
    objs.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1191 842] /Contents ${5 + i * 2} 0 R ${links.some((l) => l.pagina === i) ? `/Annots [${links.flatMap((l, k) => (l.pagina === i ? [`${4 + 2 * n + k} 0 R`] : [])).join(" ")}] ` : ""}/Resources << /Font << /F1 3 0 R >> >> >>`,
    );
    objs.push(`<< /Length ${fluxo.length} >>\nstream\n${fluxo}\nendstream`);
  });
  links.forEach((l, k) =>
    objs.push(
      `<< /Type /Annot /Subtype /Link /Rect [100 ${600 - k * 100} 600 ${700 - k * 100}] /Border [0 0 0] /A << /S /URI /URI (${l.url}) >> >>`,
    ),
  );
  let pdf = "%PDF-1.4\n";
  const posicoes: number[] = [];
  objs.forEach((o, i) => {
    posicoes.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const p of posicoes) pdf += `${String(p).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, "latin1");
}
const LINK_DA_LOJA = "https://www.leroymerlin.com.br/produto";
const CADERNO = trabalho(
  "t12",
  "projeto-executivo",
  "Projeto executivo da sala",
  CASA,
  "PRONTO",
  {
    rodada: 1,
    comentario: null,
    decisoes: {},
    resultado: {
      resumo: "Caderno com 3 pranchas.",
      caderno: {
        paginas: 3,
        pranchas: [
          { tipo: "capa", titulo: "Capa" },
          { tipo: "compras", titulo: "Lista de compras" },
          { tipo: "montagem", titulo: "Montagem" },
        ],
        total: "R$ 4.820,00",
      },
    },
  },
);

const setorizacao = (jaPedido: boolean) =>
  trabalho("t6", "arquitetura", "Setorização da casa", CASA, "PRONTO", {
    rodada: 1,
    comentario: null,
    decisoes: {},
    proximo: { agente: "design-3d", jaPedido },
    resultado: {
      resumo: "Três alternativas. Recomendo a A.",
      secoes: [
        { titulo: "Alternativa A", texto: "Sala voltada para o jardim." },
      ],
    },
  });

/** Sem placa de vídeo, como no CI, montar o 3D ocupa a página por segundos: espera antes de tocar nela. */
async function esperar3D(page: Page) {
  test.slow();
  await expect(
    page.frameLocator('iframe[title="3D do ambiente"]').locator("#hora"),
  ).toBeVisible({ timeout: 40000 });
}

async function preparar(
  page: Page,
  { ligado = true, trabalhos }: { ligado?: boolean; trabalhos?: T[] } = {},
) {
  const lista = structuredClone(
    trabalhos ?? [
      REVISAO,
      ESTANTE,
      trabalho("t3", "design-3d", "Volume da recepção", CASA, "ANDANDO", {
        passo: "Lendo planta.pdf",
      }),
      trabalho("t4", "arquitetura", "Setorização", APTO, "APROVADO"),
      trabalho("t5", "arquitetura", "Programa", APTO, "FALHOU", {
        erro: "Claude desconectado",
      }),
    ],
  );
  const enviados: { acao: string; corpo: T }[] = [];
  await page.route("**/api/**", (route) => {
    const url = new URL(route.request().url());
    if (!url.pathname.startsWith("/api/")) return route.fallback();
    return route.fulfill({ status: 200, json: [] });
  });
  await page.route("**/api/sessao", (route) =>
    route.fulfill({ status: 200, json: TITULAR }),
  );
  await page.route("**/api/projetos", (route) =>
    route.fulfill({ status: 200, json: PROJETOS }),
  );
  await page.route("**/api/projetos/p1", (route) =>
    route.fulfill({ status: 200, json: PROJETOS[0] }),
  );
  await page.route("**/api/estudio", (route) =>
    route.fulfill({
      status: 200,
      json: {
        trabalhos: lista,
        ligado,
        sugestoes: {
          "projeto-executivo": {
            projetoId: "p2",
            projeto: "Apartamento 82",
            etapa: "EXECUTIVO",
          },
        },
      },
    }),
  );
  await page.route("**/api/estudio/trabalhos**", (route) => {
    const corpo = route.request().postDataJSON();
    enviados.push({ acao: "pedir", corpo });
    const novo = trabalho("t9", corpo.agente, corpo.pedido, CASA, "ANDANDO", {
      passo: "Lendo os dados do projeto",
    });
    lista.unshift(novo);
    return route.fulfill({ status: 201, json: novo });
  });
  await page.route("**/api/estudio/trabalhos/**", (route) => {
    const [id, acao] = new URL(route.request().url()).pathname
      .split("/")
      .slice(4);
    if (acao === "caderno")
      return route.fulfill({
        status: 200,
        contentType: "application/pdf",
        body: pdfDeTeste(
          ["Capa", "Lista de compras", "Montagem"],
          [{ pagina: 1, url: LINK_DA_LOJA }],
        ),
      });
    if (acao === "arquivos")
      return route.fulfill({
        status: 200,
        contentType: "image/png",
        body: PNG,
      });
    const t = lista.find((x) => x.id === id);
    if (!t)
      return route.fulfill({
        status: 404,
        json: { erro: "trabalho_nao_encontrado" },
      });
    if (acao) {
      const corpo = route.request().postDataJSON() ?? {};
      enviados.push({ acao, corpo });
      const decisoes = t.decisoes as Record<string, string>;
      if (acao === "aprovar") {
        if (corpo.escolha) t.escolha = corpo.escolha;
        const proximo = t.proximo as { agente: string } | undefined;
        const comecou = corpo.seguir && proximo ? proximo.agente : null;
        delete t.proximo;
        t.estado = "APROVADO";
        if (comecou)
          lista.unshift(
            trabalho("t8", comecou, "Estudo de volume", CASA, "ANDANDO"),
          );
        return route.fulfill({ status: 200, json: { ...t, comecou } });
      }
      if (acao === "devolver") t.estado = "DEVOLVIDO";
      if (acao === "tentar") t.estado = "ANDANDO";
      if (acao === "decisao" && corpo.decisao)
        decisoes[corpo.achado] = corpo.decisao;
      if (acao === "decisao" && !corpo.decisao) delete decisoes[corpo.achado];
    }
    return route.fulfill({ status: 200, json: t });
  });
  return enviados;
}

const lista = (page: Page) =>
  page
    .getByRole("list", { name: "Trabalhos dos agentes" })
    .getByRole("listitem");

for (const [nome, viewport] of [
  ["computador", { width: 1440, height: 900 }],
  ["celular", { width: 390, height: 844 }],
] as const) {
  test.describe(`Estúdio no ${nome}`, () => {
    test.use({ viewport });

    test("mostra os trabalhos, os quatro agentes e quem está na hora", async ({
      page,
    }) => {
      await preparar(page);
      await page.goto("/estudio");
      await expect(lista(page)).toHaveCount(5);
      await expect(lista(page).nth(0)).toContainText(
        "Agente de revisão de executivos · Casa Jatobá",
      );
      await expect(lista(page).nth(0)).toContainText("Esperando você");
      await expect(lista(page).nth(2)).toContainText("Em andamento");
      await expect(lista(page).nth(2)).toContainText("Lendo planta.pdf");
      await expect(lista(page).nth(2).getByRole("link")).toHaveCount(0);
      await expect(
        lista(page).nth(3).getByRole("link", { name: "Abrir: Setorização" }),
      ).toBeVisible();
      const agentes = page
        .getByRole("list", { name: "Agentes", exact: true })
        .getByRole("listitem");
      await expect(agentes).toHaveCount(4);
      await expect(agentes.nth(2)).toContainText(
        "Hora de chamar: Apartamento 82 está em Executivo",
      );
      await expect(page.getByLabel("2 esperando você").first()).toBeVisible();
      const [largura, janela] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        window.innerWidth,
      ]);
      expect(largura).toBeLessThanOrEqual(janela);
    });

    test("pede um trabalho com o agente e o projeto certos", async ({
      page,
    }) => {
      const enviados = await preparar(page);
      await page.goto("/estudio");
      await page
        .getByRole("button", { name: "Pedir trabalho: Projeto executivo" })
        .click();
      const janela = page.getByRole("dialog", { name: "Pedir trabalho" });
      await expect(janela.getByLabel("Agente")).toHaveValue(
        "projeto-executivo",
      );
      await expect(janela.getByLabel("Projeto")).toHaveValue("p2");
      await janela
        .getByLabel("O que você precisa")
        .fill("Quadro de esquadrias");
      await janela.getByRole("button", { name: "Enviar ao agente" }).click();
      await expect(janela).toHaveCount(0);
      await expect(page.getByText("Pedido enviado ao agente")).toBeVisible();
      await expect(lista(page).nth(0)).toContainText("Quadro de esquadrias");
      expect(enviados).toEqual([
        {
          acao: "pedir",
          corpo: {
            agente: "projeto-executivo",
            projetoId: "p2",
            pedido: "Quadro de esquadrias",
          },
        },
      ]);
    });

    test("revisão: só conclui com tudo decidido, e dá para desfazer", async ({
      page,
    }) => {
      const enviados = await preparar(page);
      await page.goto("/estudio/t1");
      const concluir = page.getByRole("button", { name: "Concluir revisão" });
      await expect(
        page.getByRole("button", {
          name: "Apontamento 2: Porta com duas medidas",
        }),
      ).toBeVisible();
      await expect(concluir).toBeDisabled();
      await expect(page.getByText("Faltam 2")).toBeVisible();
      await page
        .getByRole("button", { name: "Corrigir: Janela sem peitoril" })
        .click();
      await page
        .getByRole("button", { name: "Não procede: Porta com duas medidas" })
        .click();
      await expect(page.getByText("A correção vira tarefa")).toBeVisible();
      await page
        .getByRole("button", { name: "Desfazer: Porta com duas medidas" })
        .click();
      await expect(page.getByText("Faltam 1")).toBeVisible();
      await page
        .getByRole("button", { name: "Corrigir: Porta com duas medidas" })
        .click();
      await concluir.click();
      await expect(
        page.getByText("Revisão concluída. 2 correções foram para as tarefas"),
      ).toBeVisible();
      await expect(concluir).toBeDisabled();
      expect(enviados.at(-1)?.acao).toBe("aprovar");
    });

    test("caderno: abre no leitor, troca de prancha e oferece o PDF", async ({
      page,
    }) => {
      await preparar(page, { trabalhos: [CADERNO] });
      await page.goto("/estudio/t12");
      const caderno = page
        .getByRole("region", { name: "Caderno" })
        .or(page.locator("section.caderno"));
      await expect(
        caderno.getByRole("heading", { name: "Caderno" }),
      ).toBeVisible();
      await expect(caderno.getByText("3 pranchas")).toBeVisible();
      await expect(
        caderno.getByRole("group", { name: "Prancha 1 de 3: Capa" }),
      ).toBeVisible();
      await expect(caderno.locator("canvas")).toBeVisible();
      await expect(caderno.getByText("Carregando o caderno...")).toHaveCount(0);
      await expect(caderno.getByText("R$ 4.820,00")).toBeVisible();
      const baixar = caderno.getByRole("link", {
        name: "Baixar o caderno (PDF)",
      });
      await expect(baixar).toHaveAttribute(
        "href",
        "/api/estudio/trabalhos/t12/caderno?baixar=1",
      );
      if (process.env.PRINTS)
        await page.screenshot({
          path: `${process.env.PRINTS}/${nome}-caderno.png`,
        });
      await caderno.getByRole("button", { name: "3. Montagem" }).click();
      await expect(
        caderno.getByRole("group", { name: "Prancha 3 de 3: Montagem" }),
      ).toBeVisible();
      // Sem rolagem lateral da tela
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      await page.getByRole("button", { name: "Aprovar" }).click();
      await expect(page.getByText("Aprovado por você.")).toBeVisible();
    });

    test("caderno: troca de prancha pela lista e mostra o carregando", async ({
      page,
    }) => {
      await preparar(page, { trabalhos: [CADERNO] });
      await page.route(
        "**/api/estudio/trabalhos/t12/caderno",
        async (route) => {
          await new Promise((r) => setTimeout(r, 700));
          await route.fulfill({
            status: 200,
            contentType: "application/pdf",
            body: pdfDeTeste(["Capa", "Lista de compras", "Montagem"]),
          });
        },
      );
      await page.goto("/estudio/t12");
      const caderno = page.locator("section.caderno");
      await expect(caderno.getByText("Carregando o caderno...")).toBeVisible();
      await expect(caderno.getByText("Carregando o caderno...")).toHaveCount(0);
      const primeira = caderno.getByRole("button", { name: "1. Capa" });
      const segunda = caderno.getByRole("button", {
        name: "2. Lista de compras",
      });
      await expect(primeira).toHaveAttribute("aria-current", "true");
      await segunda.click();
      await expect(segunda).toHaveAttribute("aria-current", "true");
      await expect(primeira).toHaveAttribute("aria-current", "false");
      await expect(
        caderno.getByRole("group", {
          name: "Prancha 2 de 3: Lista de compras",
        }),
      ).toBeVisible();
      await expect(
        caderno.getByText("Prancha 2 de 3: Lista de compras"),
      ).toBeVisible();
    });

    test("caderno: o link do produto abre a loja em outra aba, só https", async ({
      page,
    }) => {
      await preparar(page, { trabalhos: [CADERNO] });
      await page.goto("/estudio/t12");
      const caderno = page.locator("section.caderno");
      await caderno
        .getByRole("button", { name: "2. Lista de compras" })
        .click();
      const link = caderno.getByRole("link", {
        name: "Abrir www.leroymerlin.com.br em outra aba",
      });
      await expect(link).toHaveAttribute("href", LINK_DA_LOJA);
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noopener/);
      // A primeira prancha não tem link
      await caderno.getByRole("button", { name: "1. Capa" }).click();
      await expect(
        caderno.getByRole("link", { name: /em outra aba/ }),
      ).toHaveCount(0);
    });

    test("caderno: link que não é https é descartado e não derruba a página", async ({
      page,
    }) => {
      await preparar(page, { trabalhos: [CADERNO] });
      await page.route("**/api/estudio/trabalhos/t12/caderno", (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/pdf",
          body: pdfDeTeste(
            ["Capa", "Lista de compras", "Montagem"],
            [
              { pagina: 1, url: "http://www.leroymerlin.com.br/inseguro" },
              { pagina: 1, url: "javascript:alert(1)" },
              { pagina: 1, url: "https://" },
              { pagina: 1, url: LINK_DA_LOJA },
            ],
          ),
        }),
      );
      await page.goto("/estudio/t12");
      const caderno = page.locator("section.caderno");
      await caderno
        .getByRole("button", { name: "2. Lista de compras" })
        .click();
      await expect(
        caderno.getByRole("link", { name: /em outra aba/ }),
      ).toHaveCount(1);
      await expect(
        caderno.getByRole("link", {
          name: "Abrir www.leroymerlin.com.br em outra aba",
        }),
      ).toHaveAttribute("href", LINK_DA_LOJA);
      await expect(
        caderno.getByRole("group", {
          name: "Prancha 2 de 3: Lista de compras",
        }),
      ).toBeVisible();
      await expect(
        caderno.getByText("Não consegui abrir o caderno"),
      ).toHaveCount(0);
    });

    test("caderno: se o PDF não abre, diz e deixa baixar", async ({ page }) => {
      await preparar(page, { trabalhos: [CADERNO] });
      await page.route("**/api/estudio/trabalhos/t12/caderno", (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/pdf",
          body: "lixo",
        }),
      );
      await page.goto("/estudio/t12");
      await expect(
        page.getByText("Não consegui abrir o caderno. Tente baixar."),
      ).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Baixar o caderno (PDF)" }),
      ).toBeVisible();
    });

    test("sem caderno a tela é a de sempre", async ({ page }) => {
      await preparar(page);
      await page.goto("/estudio/t2");
      await expect(page.getByRole("heading", { name: "Caderno" })).toHaveCount(
        0,
      );
    });

    test("revisão: devolve pela janela", async ({ page }) => {
      const enviados = await preparar(page);
      await page.goto("/estudio/t1");
      await page.getByRole("button", { name: "Devolver", exact: true }).click();
      const janela = page.getByRole("dialog", { name: "Devolver ao agente" });
      await janela
        .getByLabel("O que ele deve refazer")
        .fill("Confira os níveis");
      await janela
        .getByRole("button", { name: "Devolver", exact: true })
        .click();
      await expect(page).toHaveURL(/\/estudio$/);
      await expect(lista(page).nth(0)).toContainText(
        "Refazendo com seu comentário",
      );
      expect(enviados).toEqual([
        { acao: "devolver", corpo: { comentario: "Confira os níveis" } },
      ]);
    });

    test("aprovar a arquitetura já chama o Design 3D, com o comentário", async ({
      page,
    }) => {
      const enviados = await preparar(page, {
        trabalhos: [setorizacao(false)],
      });
      await page.goto("/estudio/t6");
      const seguir = page.getByRole("checkbox", {
        name: /começar Design 3D com esta entrega/,
      });
      await expect(seguir).toBeChecked();
      await page
        .getByLabel("Comentário para o agente")
        .fill("Siga a alternativa B");
      await seguir.scrollIntoViewIfNeeded();
      if (process.env.PRINTS)
        await page.screenshot({
          path: `${process.env.PRINTS}/${nome}-aprovar.png`,
        });
      await page.getByRole("button", { name: "Aprovar" }).click();
      await expect(
        page.getByText("Design 3D é o próximo e já recebeu o pedido"),
      ).toBeVisible();
      expect(enviados).toEqual([
        {
          acao: "aprovar",
          corpo: { seguir: true, comentario: "Siga a alternativa B" },
        },
      ]);
      await page.getByRole("link", { name: "Voltar ao estúdio" }).click();
      await expect(lista(page).nth(0)).toContainText("Em andamento");
    });

    test("não repete o Design 3D que ela já chamou, a não ser que ela marque", async ({
      page,
    }) => {
      const enviados = await preparar(page, { trabalhos: [setorizacao(true)] });
      await page.goto("/estudio/t6");
      await expect(
        page.getByRole("checkbox", { name: /começar Design 3D/ }),
      ).not.toBeChecked();
      await expect(page.getByText("Você já chamou este agente")).toBeVisible();
      await page.getByRole("button", { name: "Aprovar" }).click();
      await expect(page.getByText("Aprovado por você.")).toBeVisible();
      expect(enviados[0].corpo).toEqual({ seguir: false, comentario: "" });
    });

    test("anda pelo 3D do agente, que fica isolado do sistema", async ({
      page,
    }) => {
      // Sem placa de vídeo, como no CI, cada quadro do 3D demora: mais tempo, com as mesmas conferências
      test.slow();
      const saiu: (string | undefined)[] = [];
      const fora = createServer((pedido, r) => {
        saiu.push(pedido.url);
        r.end();
      });
      await new Promise<void>((r) => fora.listen(0, "127.0.0.1", r));
      const endereco = `http://127.0.0.1:${(fora.address() as AddressInfo).port}`;
      await preparar(page, { trabalhos: [SALA] });
      await page.goto("/estudio/t7");
      const quadro = page.frameLocator('iframe[title="3D do ambiente"]');
      await expect(quadro.getByRole("button", { name: "Porta" })).toBeVisible({
        timeout: 20000,
      });
      // No celular a barra de baixo cobre a faixa de vistas, que fica rente ao fim do quadro: centraliza o quadro inteiro na tela
      await page
        .locator('iframe[title="3D do ambiente"]')
        .evaluate((q) => q.scrollIntoView({ block: "center" }));
      for (const nome of ["Planta", "Noite", "Medidas"]) {
        await quadro
          .getByRole("button", { name: nome })
          .click({ timeout: 20000 });
        await expect(
          quadro.getByRole("button", { name: nome }),
        ).toHaveAttribute("aria-pressed", "true", { timeout: 20000 });
      }
      await page
        .getByRole("button", { name: "Tela cheia" })
        .click({ timeout: 20000 });
      await page
        .getByRole("button", { name: "Sair da tela cheia" })
        .click({ timeout: 20000 });
      await expect(page).not.toHaveTitle("invadiu");
      // O quadro não fala com ninguém nem leva a tela para outro endereço
      const f = page.frames().find((x) => x.url().endsWith("/palco.html"))!;
      const chegou = await f.evaluate(
        (u) =>
          fetch(`${u}/busca`, { mode: "no-cors" }).then(
            () => true,
            () => false,
          ),
        endereco,
      );
      expect(chegou).toBe(false);
      await f.evaluate((u) => {
        location.href = `${u}/pagina`;
      }, endereco);
      await page.waitForTimeout(500);
      expect(saiu).toEqual([]);
      fora.close();
    });

    test("ambiente atual: sem Aprovar, e fazer as propostas devolve o mesmo trabalho", async ({
      page,
    }) => {
      const enviados = await preparar(page, { trabalhos: [AMBIENTE_ATUAL] });
      await page.goto("/estudio/t10");
      await esperar3D(page);
      await expect(
        page.getByText("Ambiente atual", { exact: true }),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "Aprovar" })).toHaveCount(
        0,
      );
      await expect(
        page.getByRole("button", { name: "Devolver com comentário" }),
      ).toBeVisible();
      await expect(page.getByRole("radio")).toHaveCount(0);
      const quadro = page.frameLocator('iframe[title="3D do ambiente"]');
      await expect(quadro.getByRole("button", { name: "Atual" })).toBeVisible({
        timeout: 20000,
      });
      // Só a versão que o ambiente atual tem
      await expect(
        quadro.getByRole("button", { name: "Sala aberta" }),
      ).toHaveCount(0);
      await page.waitForTimeout(1500);
      await page
        .getByRole("button", { name: "Está certo, fazer as propostas" })
        .scrollIntoViewIfNeeded();
      if (process.env.PRINTS) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(1500);
        await page.screenshot({
          path: `${process.env.PRINTS}/${nome}-fase-atual-topo.png`,
        });
        await page
          .getByRole("button", { name: /Está certo|Aprovar/ })
          .first()
          .scrollIntoViewIfNeeded();
      }
      if (process.env.PRINTS)
        await page.screenshot({
          path: `${process.env.PRINTS}/${nome}-fase-atual.png`,
        });
      await page
        .getByRole("button", { name: "Está certo, fazer as propostas" })
        .click();
      await expect(page.getByText("Propostas pedidas ao agente")).toBeVisible();
      await expect(page).toHaveURL(/\/estudio$/);
      expect(enviados).toEqual([
        { acao: "devolver", corpo: { propostas: true } },
      ]);
    });

    test("ambiente atual: fazer as propostas leva o comentário, e devolver só o comentário", async ({
      page,
    }) => {
      const enviados = await preparar(page, {
        trabalhos: [
          structuredClone(AMBIENTE_ATUAL),
          structuredClone({ ...AMBIENTE_ATUAL, id: "t12" }),
        ],
      });
      await page.goto("/estudio/t10");
      await esperar3D(page);
      await page
        .getByLabel("Comentário para o agente")
        .fill("Pé-direito é 2,70");
      await page
        .getByRole("button", { name: "Está certo, fazer as propostas" })
        .click();
      await expect(page.getByText("Propostas pedidas ao agente")).toBeVisible();
      await expect(page).toHaveURL(/\/estudio$/);
      await page.goto("/estudio/t12");
      await esperar3D(page);
      const comentario = page.getByLabel("Comentário para o agente");
      await comentario.fill("A porta é mais à direita");
      await expect(comentario).toHaveValue("A porta é mais à direita");
      await page
        .getByRole("button", { name: "Devolver com comentário" })
        .click();
      await expect(page).toHaveURL(/\/estudio$/);
      expect(enviados).toEqual([
        {
          acao: "devolver",
          corpo: { propostas: true, comentario: "Pé-direito é 2,70" },
        },
        { acao: "devolver", corpo: { comentario: "A porta é mais à direita" } },
      ]);
    });

    test("propostas: devolver com comentário não leva escolha nem pede propostas", async ({
      page,
    }) => {
      const enviados = await preparar(page, { trabalhos: [PROPOSTAS] });
      await page.goto("/estudio/t11");
      await esperar3D(page);
      const primeira = page
        .getByRole("radio", { name: "Escolher esta proposta" })
        .first();
      await primeira.check();
      await expect(primeira).toBeChecked();
      const comentario = page.getByLabel("Comentário para o agente");
      await comentario.fill("Mais luz");
      await expect(comentario).toHaveValue("Mais luz");
      await page
        .getByRole("button", { name: "Devolver com comentário" })
        .click();
      await expect(page).toHaveURL(/\/estudio$/);
      expect(enviados).toEqual([
        { acao: "devolver", corpo: { comentario: "Mais luz" } },
      ]);
    });

    test("propostas: Aprovar só habilita com a escolha, que vai junto", async ({
      page,
    }) => {
      const enviados = await preparar(page, { trabalhos: [PROPOSTAS] });
      await page.goto("/estudio/t11");
      await esperar3D(page);
      await expect(
        page.getByText("Duas propostas", { exact: true }),
      ).toBeVisible();
      const cartoes = page.getByRole("radio", {
        name: "Escolher esta proposta",
      });
      await expect(cartoes).toHaveCount(2);
      await expect(
        page.getByRole("heading", { name: "Sala em L" }),
      ).toBeVisible();
      await expect(page.getByText("O que perde").first()).toBeVisible();
      const aprovar = page.getByRole("button", { name: "Aprovar" });
      await expect(aprovar).toBeDisabled();
      const quadro = page.frameLocator('iframe[title="3D do ambiente"]');
      await expect(
        quadro.getByRole("button", { name: "Sala em L" }),
      ).toBeVisible({ timeout: 20000 });
      await page.waitForTimeout(1500);
      await cartoes.nth(1).check();
      await expect(aprovar).toBeEnabled();
      await page
        .getByLabel("Comentário para o agente")
        .fill("Mais luz na leitura");
      await aprovar.scrollIntoViewIfNeeded();
      if (process.env.PRINTS) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(1500);
        await page.screenshot({
          path: `${process.env.PRINTS}/${nome}-fase-propostas-topo.png`,
        });
        await page
          .getByRole("button", { name: /Está certo|Aprovar/ })
          .first()
          .scrollIntoViewIfNeeded();
      }
      if (process.env.PRINTS)
        await page.screenshot({
          path: `${process.env.PRINTS}/${nome}-fase-propostas.png`,
        });
      const [largura, janela] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        window.innerWidth,
      ]);
      expect(largura).toBeLessThanOrEqual(janela);
      await aprovar.click();
      await expect(
        page.getByText("Trabalho aprovado, proposta escolhida: Sala em L"),
      ).toBeVisible();
      expect(enviados).toEqual([
        {
          acao: "aprovar",
          corpo: {
            seguir: true,
            comentario: "Mais luz na leitura",
            escolha: "b",
          },
        },
      ]);
    });

    test("confere a entrega e exige comentário para devolver", async ({
      page,
    }) => {
      const enviados = await preparar(page);
      await page.goto("/estudio/t2");
      await expect(
        page.getByRole("heading", {
          name: "Lista de peças da estante da sala, Apartamento 82",
        }),
      ).toBeVisible();
      await expect(page.getByRole("row", { name: "Lateral 2" })).toBeVisible();
      await expect(
        page.getByRole("img", { name: "2400 × 2100 mm" }),
      ).toBeVisible();
      await expect(page.getByText("A TV vai no vão do meio?")).toBeVisible();
      await expect(page.getByText("**")).toHaveCount(0);
      await page.getByRole("button", { name: "Ampliar o desenho" }).click();
      const desenho = page.getByRole("dialog", { name: "Desenho" });
      await expect(
        desenho.getByRole("img", { name: "2400 × 2100 mm" }),
      ).toBeVisible();
      await desenho.getByRole("button", { name: "Fechar" }).click();
      await expect(
        page
          .getByRole("img", { name: "Estudo de volume com 1 volumes" })
          .locator("canvas"),
      ).toBeVisible();
      expect(await page.evaluate(() => "invadiu" in window)).toBe(false);
      await page
        .getByRole("button", { name: "Devolver com comentário" })
        .click();
      await expect(
        page.getByText("Escreva o que o agente deve mudar"),
      ).toBeVisible();
      expect(enviados).toEqual([]);
      await page.getByRole("button", { name: "Aprovar" }).click();
      await expect(page.getByText("Aprovado por você.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Aprovar" })).toHaveCount(
        0,
      );
    });
  });
}

test("avisa quando os agentes estão desligados e tenta de novo o que falhou", async ({
  page,
}) => {
  const enviados = await preparar(page, { ligado: false });
  await page.goto("/estudio");
  await expect(
    page.getByText("Os agentes estão desligados neste computador"),
  ).toBeVisible();
  await expect(lista(page).nth(4)).toContainText("Claude desconectado");
  await page.getByRole("button", { name: "Tentar de novo: Programa" }).click();
  await expect(lista(page).nth(4)).toContainText("Em andamento");
  expect(enviados[0].acao).toBe("tentar");
});

test("o projeto tem a aba Agentes só com os trabalhos dele", async ({
  page,
}) => {
  await preparar(page);
  await page.goto("/projetos/p1?aba=agentes");
  const itens = page
    .getByRole("list", { name: "Trabalhos deste projeto" })
    .getByRole("listitem");
  await expect(itens).toHaveCount(2);
  await page.getByRole("button", { name: "Pedir trabalho" }).click();
  await expect(page.getByRole("dialog").getByLabel("Projeto")).toHaveValue(
    "p1",
  );
});

test("o Painel leva ao trabalho que o agente terminou", async ({ page }) => {
  await preparar(page);
  await page.goto("/painel");
  const precisa = page.getByRole("region", { name: "Precisa de você" });
  await expect(precisa.getByText("Agente terminou").first()).toBeVisible();
  await precisa.getByRole("link", { name: "Conferir" }).first().click();
  await expect(page).toHaveURL(/\/estudio\/t1$/);
});

test("o sino lista o mesmo trabalho pronto do Painel e conta no total", async ({
  page,
}) => {
  await preparar(page);
  await page.goto("/painel");
  const precisa = page.getByRole("region", { name: "Precisa de você" });
  await expect(precisa.getByRole("listitem")).toHaveCount(2);
  await expect(
    page.getByRole("button", { name: "Avisos, 2 novos" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Avisos/ }).click();
  const lateral = page.getByRole("dialog", { name: "Avisos" }).locator("li");
  await expect(lateral).toHaveCount(2);
  await expect(lateral.first()).toContainText("Agente terminou");
});
