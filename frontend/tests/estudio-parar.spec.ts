import { expect, test, type Page } from "@playwright/test";

const TITULAR = { id: "1", nome: "Ana", email: "ana@studio.com", papel: "TITULAR", escritorio: "Studio Teste" };
const CASA = { id: "p1", nome: "Casa Jatobá" };

type T = Record<string, unknown>;
const trabalho = (id: string, agente: string, titulo: string, estado: string, extra: T = {}): T => ({
  id,
  agente,
  titulo,
  projeto: CASA,
  estado,
  passo: null,
  erro: null,
  temResultado: false,
  ...extra,
});

async function preparar(page: Page, { trabalhos, pdf = true, conflito = false }: { trabalhos: T[]; pdf?: boolean; conflito?: boolean }) {
  const lista = structuredClone(trabalhos);
  const chamadas: string[] = [];
  await page.route("**/api/**", (route) => route.fulfill({ status: 200, json: [] }));
  await page.route("**/api/sessao", (route) => route.fulfill({ status: 200, json: TITULAR }));
  await page.route("**/api/projetos", (route) => route.fulfill({ status: 200, json: [] }));
  await page.route("**/api/projetos/p1/arquivos", (route) =>
    route.fulfill({
      status: 200,
      json: pdf ? [{ id: "a1", nome: "Arquitetura - Setorização.pdf", versaoAtual: 1, versoes: [{ numero: 1, agente: "arquitetura" }] }] : [],
    }),
  );
  await page.route("**/api/estudio", (route) => route.fulfill({ status: 200, json: { trabalhos: lista, ligado: true, sugestoes: {} } }));
  await page.route("**/api/estudio/trabalhos/**", (route) => {
    const req = route.request();
    const [id, acao] = new URL(req.url()).pathname.split("/").slice(4);
    const t = lista.find((x) => x.id === id);
    chamadas.push(`${req.method()} ${id}${acao ? "/" + acao : ""}${req.url().includes("parar=1") ? "?parar=1" : ""}`);
    if (!t) return route.fulfill({ status: 404, json: { erro: "trabalho_nao_encontrado" } });
    if (conflito && req.method() !== "GET") return route.fulfill({ status: 409, json: { erro: "estado_mudou" } });
    if (req.method() === "DELETE") {
      lista.splice(lista.indexOf(t), 1);
      return route.fulfill({ status: 204 });
    }
    if (acao === "parar") t.estado = "PARADO";
    if (acao === "tentar") t.estado = "ANDANDO";
    return route.fulfill({ status: 200, json: { ...t, rodada: 1, comentario: null, resultado: null, decisoes: {}, escolha: null } });
  });
  return chamadas;
}

const ANDANDO = trabalho("t1", "design-3d", "Volume da recepção", "ANDANDO", { passo: "Lendo planta.pdf" });
const APROVADO = trabalho("t2", "arquitetura", "Setorização", "APROVADO");
const itens = (page: Page) => page.getByRole("list", { name: "Trabalhos dos agentes" }).getByRole("listitem");

for (const [nome, viewport] of [
  ["computador", { width: 1440, height: 900 }],
  ["celular", { width: 390, height: 844 }],
] as const) {
  test.describe(`Parar e excluir no ${nome}`, () => {
    test.use({ viewport });

    test("parar vira Parado, e dele sai Tentar de novo ou Excluir", async ({ page }) => {
      const chamadas = await preparar(page, { trabalhos: [ANDANDO] });
      await page.goto("/estudio");
      await expect(itens(page).first()).toContainText("Em andamento");
      await page.getByRole("button", { name: "Parar: Volume da recepção" }).click();
      await expect(itens(page).first()).toContainText("Parado");
      await expect(itens(page).first()).toContainText("Você parou este trabalho.");
      expect(chamadas).toContain("POST t1/parar");
      await expect(page.getByRole("button", { name: "Parar: Volume da recepção" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Excluir: Volume da recepção" })).toBeVisible();
      await page.getByRole("button", { name: "Tentar de novo: Volume da recepção" }).click();
      await expect(itens(page).first()).toContainText("Em andamento");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });

    test("excluir pede confirmação e avisa do PDF do trabalho aprovado", async ({ page }) => {
      const chamadas = await preparar(page, { trabalhos: [APROVADO] });
      await page.goto("/estudio");
      await page.getByRole("button", { name: "Excluir: Setorização" }).click();
      const janela = page.getByRole("dialog");
      await expect(janela).toContainText("Não dá para desfazer.");
      await expect(janela).toContainText("O PDF desta entrega continua em Arquivos.");
      await expect(janela.getByRole("button", { name: "Cancelar" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(janela).toHaveCount(0);
      expect(chamadas.filter((c) => c.startsWith("DELETE"))).toEqual([]);
      await page.getByRole("button", { name: "Excluir: Setorização" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
      await expect(itens(page)).toHaveCount(1);
      await page.getByRole("button", { name: "Excluir: Setorização" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Excluir", exact: true }).click();
      await expect(itens(page)).toHaveCount(0);
      await expect(page.getByText("Trabalho excluído")).toBeVisible();
      expect(chamadas).toContain("DELETE t2");
    });

    test("sem PDF guardado a confirmação não fala dele", async ({ page }) => {
      await preparar(page, { trabalhos: [APROVADO], pdf: false });
      await page.goto("/estudio");
      await page.getByRole("button", { name: "Excluir: Setorização" }).click();
      await expect(page.getByRole("dialog")).not.toContainText("Arquivos");
    });

    test("Parar e excluir faz os dois em um passo, com a mesma confirmação", async ({ page }) => {
      const chamadas = await preparar(page, { trabalhos: [ANDANDO] });
      await page.goto("/estudio");
      await page.getByRole("button", { name: "Parar e excluir: Volume da recepção" }).click();
      const janela = page.getByRole("dialog");
      await expect(janela).toContainText("O agente para agora");
      await janela.getByRole("button", { name: "Parar e excluir" }).click();
      await expect(itens(page)).toHaveCount(0);
      expect(chamadas).toContain("DELETE t1?parar=1");
    });

    test("trabalho que já mudou mostra o aviso sem erro técnico", async ({ page }) => {
      await preparar(page, { trabalhos: [ANDANDO], conflito: true });
      await page.goto("/estudio");
      await page.getByRole("button", { name: "Parar: Volume da recepção" }).click();
      await expect(page.getByText("O trabalho já mudou. Atualize a tela.")).toBeVisible();
    });

    test("na tela do trabalho parado: texto, tentar de novo e excluir voltando à lista", async ({ page }) => {
      await preparar(page, { trabalhos: [trabalho("t1", "design-3d", "Volume da recepção", "PARADO")] });
      await page.goto("/estudio/t1");
      await expect(page.getByText("Você parou este trabalho.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
      await page.getByRole("button", { name: "Excluir: Volume da recepção" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Excluir", exact: true }).click();
      await expect(page).toHaveURL(/\/estudio$/);
      await expect(page.getByText("Trabalho excluído")).toBeVisible();
    });

    test("trabalho excluído em outra janela: a tela diz e volta à lista", async ({ page }) => {
      await preparar(page, { trabalhos: [ANDANDO] });
      await page.goto("/estudio/t1");
      await expect(page.getByRole("button", { name: "Parar: Volume da recepção" })).toBeVisible();
      await page.route("**/api/estudio/trabalhos/t1**", (route) => route.fulfill({ status: 404, json: { erro: "trabalho_nao_encontrado" } }));
      await page.getByRole("button", { name: "Parar: Volume da recepção" }).click();
      await expect(page).toHaveURL(/\/estudio$/);
      await expect(page.getByText("Este trabalho foi excluído").first()).toBeVisible();
    });

    test("na tela do trabalho andando: Parar e Parar e excluir", async ({ page }) => {
      await preparar(page, { trabalhos: [ANDANDO] });
      await page.goto("/estudio/t1");
      await page.getByRole("button", { name: "Parar: Volume da recepção" }).click();
      await expect(page.getByText("Você parou este trabalho.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Parar e excluir: Volume da recepção" })).toHaveCount(0);
    });
  });
}
