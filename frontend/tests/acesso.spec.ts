import { expect, test, type Page } from "@playwright/test";

const TITULAR = {
  id: "1",
  nome: "Ana",
  email: "ana@studio.com",
  papel: "TITULAR",
  escritorio: "Studio Teste",
};
const EQUIPE = {
  id: "2",
  nome: "Bia",
  email: "bia@studio.com",
  papel: "EQUIPE",
  escritorio: "Studio Teste",
};

async function comSessao(page: Page, usuario: typeof TITULAR) {
  await page.route("**/api/sessao", (route) => {
    if (route.request().method() === "DELETE")
      return route.fulfill({ status: 204 });
    return route.fulfill({ status: 200, json: usuario });
  });
}

async function semSessao(page: Page, precisaCriarConta: boolean) {
  await page.route("**/api/sessao", (route) =>
    route.fulfill({ status: 401, json: { erro: "nao_autenticado" } }),
  );
  await page.route("**/api/entrada", (route) =>
    route.fulfill({ status: 200, json: { precisaCriarConta } }),
  );
}

const TODAS = [
  "Painel",
  "Agenda",
  "Tarefas",
  "Cotações",
  "Projetos",
  "Estúdio",
  "Financeiro",
  "Instagram",
  "Equipe",
];

test.describe("sem sessão", () => {
  test("banco vazio manda para criar conta, de qualquer endereço", async ({
    page,
  }) => {
    await semSessao(page, true);
    await page.goto("/projetos");
    await expect(page).toHaveURL(/\/criar-conta$/);
    await expect(
      page.getByRole("heading", { name: "Criar conta do escritório" }),
    ).toBeVisible();
    await page.goto("/entrar");
    await expect(page).toHaveURL(/\/criar-conta$/);
  });

  test("com escritório existente manda para entrar, de qualquer endereço", async ({
    page,
  }) => {
    await semSessao(page, false);
    await page.goto("/agenda");
    await expect(page).toHaveURL(/\/entrar$/);
    await page.goto("/criar-conta");
    await expect(page).toHaveURL(/\/entrar$/);
  });

  test("login com senha errada mostra a mensagem sem dizer qual campo", async ({
    page,
  }) => {
    await semSessao(page, false);
    await page.route("**/api/sessao", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({
            status: 401,
            json: { erro: "credenciais_invalidas" },
          })
        : route.fulfill({ status: 401, json: {} }),
    );
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill("ana@studio.com");
    await page.getByLabel("Senha").fill("errada-errada");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("alert")).toHaveText(
      "E-mail ou senha incorretos",
    );
  });

  test("login bloqueado mostra a mensagem de muitas tentativas", async ({
    page,
  }) => {
    await semSessao(page, false);
    await page.route("**/api/sessao", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 429, json: { erro: "muitas_tentativas" } })
        : route.fulfill({ status: 401, json: {} }),
    );
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill("ana@studio.com");
    await page.getByLabel("Senha").fill("qualquer-coisa");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("alert")).toHaveText(
      "Muitas tentativas. Tente de novo em alguns minutos",
    );
  });

  test("login certo leva ao menu do papel", async ({ page }) => {
    await semSessao(page, false);
    await page.route("**/api/sessao", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 200, json: EQUIPE })
        : route.fulfill({ status: 401, json: {} }),
    );
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill("bia@studio.com");
    await page.getByLabel("Senha").fill("senha-longa-456");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/painel$/);
    await expect(
      page.getByRole("navigation", { name: "Principal" }),
    ).toBeVisible();
  });

  test("cadastro mostra o erro ao lado do campo", async ({ page }) => {
    await semSessao(page, true);
    await page.route("**/api/conta", (route) =>
      route.fulfill({
        status: 400,
        json: {
          erro: "invalido",
          campos: { senha: "A senha precisa ter de 10 a 72 caracteres" },
        },
      }),
    );
    await page.goto("/criar-conta");
    await page.getByLabel("Nome do escritório").fill("Studio");
    await page.getByLabel("Seu nome").fill("Ana");
    await page.getByLabel("E-mail").fill("ana@studio.com");
    await page.getByLabel(/^Senha/).fill("curta");
    await page.getByRole("button", { name: "Criar conta" }).click();
    await expect(
      page.getByText("A senha precisa ter de 10 a 72 caracteres"),
    ).toBeVisible();
  });

  test("convite válido cria a conta e entra", async ({ page }) => {
    await semSessao(page, false);
    await page.route("**/api/convites/tok123", (route) =>
      route.fulfill({
        status: 200,
        json: {
          email: "bia@studio.com",
          papel: "EQUIPE",
          escritorio: "Studio Teste",
        },
      }),
    );
    await page.route("**/api/convites/tok123/aceite", (route) =>
      route.fulfill({ status: 201, json: EQUIPE }),
    );
    await page.goto("/convite/tok123");
    await expect(page.getByText("bia@studio.com")).toBeVisible();
    await page.getByLabel("Seu nome").fill("Bia");
    await page.getByLabel(/^Senha/).fill("senha-longa-456");
    await page.getByRole("button", { name: "Criar minha conta" }).click();
    await expect(page).toHaveURL(/\/painel$/);
  });

  test("convite inválido mostra a mensagem", async ({ page }) => {
    await semSessao(page, false);
    await page.route("**/api/convites/velho", (route) =>
      route.fulfill({ status: 404, json: { erro: "convite_invalido" } }),
    );
    await page.goto("/convite/velho");
    await expect(page.getByText("Convite inválido ou vencido")).toBeVisible();
  });
});

test.describe("computador", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("menu do titular tem as 8 áreas na ordem do protótipo, sem Notas fiscais", async ({
    page,
  }) => {
    await comSessao(page, TITULAR);
    await page.goto("/");
    await expect(page).toHaveURL(/\/painel$/);
    const nav = page.getByRole("navigation", { name: "Principal" });
    await expect(nav.getByRole("link")).toHaveText(TODAS);
    await expect(nav.getByRole("link", { name: "Notas fiscais" })).toHaveCount(
      0,
    );
    await page.route("**/api/cotacoes", (route) =>
      route.fulfill({ status: 200, json: [] }),
    );
    await page.goto("/cotacoes");
    await expect(
      page.getByRole("heading", { name: "Cotações e orçamentos" }),
    ).toBeVisible();
    await expect(page.getByText("Nenhum pedido ainda")).toBeVisible();
  });

  test("menu da equipe tem só Painel, Agenda, Tarefas, Projetos e Estúdio", async ({
    page,
  }) => {
    await comSessao(page, EQUIPE);
    await page.goto("/projetos");
    const nav = page.getByRole("navigation", { name: "Principal" });
    await expect(nav.getByRole("link")).toHaveText([
      "Painel",
      "Agenda",
      "Tarefas",
      "Projetos",
      "Estúdio",
    ]);
    await expect(nav.getByRole("link", { name: "Cotações" })).toHaveCount(0);
  });

  for (const caminho of ["/cotacoes", "/financeiro", "/instagram", "/equipe"]) {
    test(`equipe digitando ${caminho} não tem acesso`, async ({ page }) => {
      await comSessao(page, EQUIPE);
      await page.goto(caminho);
      await expect(
        page.getByText("Você não tem acesso a esta área"),
      ).toBeVisible();
    });
  }

  test("sair volta para a entrada", async ({ page }) => {
    await comSessao(page, TITULAR);
    await page.route("**/api/entrada", (route) =>
      route.fulfill({ status: 200, json: { precisaCriarConta: false } }),
    );
    await page.goto("/projetos");
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/entrar$/);
  });

  test("titular convida, copia o link e revoga", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await comSessao(page, TITULAR);
    let convites: unknown[] = [];
    await page.route("**/api/equipe", (route) =>
      route.fulfill({ status: 200, json: { membros: [TITULAR], convites } }),
    );
    await page.route("**/api/equipe/convites", (route) => {
      convites = [
        {
          id: "c1",
          email: "caio@studio.com",
          papel: "EQUIPE",
          expiraEm: "2027-01-04T12:00:00Z",
        },
      ];
      return route.fulfill({
        status: 201,
        json: {
          id: "c1",
          email: "caio@studio.com",
          papel: "EQUIPE",
          expiraEm: "2027-01-04T12:00:00Z",
          token: "abc123",
        },
      });
    });
    await page.route("**/api/equipe/convites/c1", (route) => {
      convites = [];
      return route.fulfill({ status: 204 });
    });
    await page.goto("/equipe");
    await expect(page.getByText("Nenhum convite pendente")).toBeVisible();
    await page.getByLabel("E-mail da pessoa").fill("caio@studio.com");
    await page.getByRole("button", { name: "Gerar convite" }).click();
    await expect(page.getByLabel("Link do convite")).toHaveValue(
      /\/convite\/abc123$/,
    );
    await page.getByRole("button", { name: "Copiar" }).click();
    await expect(page.getByRole("button", { name: "Copiado" })).toBeVisible();
    const link = await page.getByLabel("Link do convite").inputValue();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      link,
    );
    await expect(page.getByText("caio@studio.com")).toBeVisible();
    await page.getByRole("button", { name: /Revogar convite de caio/ }).click();
    await expect(page.getByText("Nenhum convite pendente")).toBeVisible();
  });

  test("sessão vencida com a tela aberta volta para a entrada", async ({
    page,
  }) => {
    let vencida = false;
    await page.route("**/api/sessao", (route) =>
      vencida
        ? route.fulfill({ status: 401, json: { erro: "nao_autenticado" } })
        : route.fulfill({ status: 200, json: TITULAR }),
    );
    await page.route("**/api/entrada", (route) =>
      route.fulfill({ status: 200, json: { precisaCriarConta: false } }),
    );
    await page.route("**/api/equipe", (route) => {
      if (!vencida)
        return route.fulfill({
          status: 200,
          json: { membros: [TITULAR], convites: [] },
        });
      return route.fulfill({ status: 401, json: { erro: "nao_autenticado" } });
    });
    await page.route("**/api/equipe/convites", (route) => {
      vencida = true;
      return route.fulfill({ status: 401, json: { erro: "nao_autenticado" } });
    });
    await page.goto("/equipe");
    await page.getByLabel("E-mail da pessoa").fill("caio@studio.com");
    await page.getByRole("button", { name: "Gerar convite" }).click();
    await expect(page).toHaveURL(/\/entrar$/);
  });

  test("e-mail que já tem acesso mostra a mensagem", async ({ page }) => {
    await comSessao(page, TITULAR);
    await page.route("**/api/equipe", (route) =>
      route.fulfill({
        status: 200,
        json: { membros: [TITULAR], convites: [] },
      }),
    );
    await page.route("**/api/equipe/convites", (route) =>
      route.fulfill({ status: 409, json: { erro: "email_ja_tem_acesso" } }),
    );
    await page.goto("/equipe");
    await page.getByLabel("E-mail da pessoa").fill("ana@studio.com");
    await page.getByRole("button", { name: "Gerar convite" }).click();
    await expect(page.getByText("Esse e-mail já tem acesso")).toBeVisible();
  });
});

test.describe("celular", () => {
  test.use({ viewport: { width: 390, height: 780 } });

  test('titular vê Painel, Agenda, Projetos, Estúdio e "Mais" com o resto', async ({
    page,
  }) => {
    await comSessao(page, TITULAR);
    await page.goto("/projetos");
    const nav = page.getByRole("navigation", { name: "Principal" });
    await expect(nav.getByRole("link")).toHaveText([
      "Painel",
      "Agenda",
      "Projetos",
      "Estúdio",
    ]);
    await nav.getByRole("button", { name: "Mais" }).click();
    const painel = page.getByRole("dialog", { name: "Mais áreas" });
    await expect(painel.getByRole("link")).toHaveText([
      "Tarefas",
      "Cotações",
      "Financeiro",
      "Instagram",
      "Equipe",
    ]);
    await painel.getByRole("link", { name: "Equipe" }).click();
    await expect(page).toHaveURL(/\/equipe$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(nav.getByRole("button", { name: "Mais" })).toHaveClass(
      /active/,
    );
    await nav.getByRole("link", { name: "Painel" }).click();
    await expect(nav.getByRole("button", { name: "Mais" })).not.toHaveClass(
      /active/,
    );
  });

  test('equipe vê Painel, Agenda, Projetos, Estúdio e "Mais" só com Tarefas', async ({
    page,
  }) => {
    await comSessao(page, EQUIPE);
    await page.goto("/projetos");
    const nav = page.getByRole("navigation", { name: "Principal" });
    await expect(nav.getByRole("link")).toHaveText([
      "Painel",
      "Agenda",
      "Projetos",
      "Estúdio",
    ]);
    await nav.getByRole("button", { name: "Mais" }).click();
    await expect(
      page.getByRole("dialog", { name: "Mais áreas" }).getByRole("link"),
    ).toHaveText(["Tarefas"]);
  });

  test("topo mostra a área, Novo e o sino; Sair fica dentro de Mais", async ({
    page,
  }) => {
    await comSessao(page, TITULAR);
    await page.goto("/agenda");
    await expect(page.locator(".topo-area")).toHaveText("Agenda");
    await expect(
      page.getByRole("button", { name: "Novo", exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /^Avisos/ })).toBeVisible();
    await page.getByRole("button", { name: "Mais" }).click();
    await expect(page.getByRole("button", { name: "Sair" })).toBeVisible();
  });

  test("sem rolagem horizontal nas telas de entrada", async ({ page }) => {
    await semSessao(page, false);
    await page.goto("/entrar");
    const largura = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      window.innerWidth,
    ]);
    expect(largura[0]).toBeLessThanOrEqual(largura[1]);
  });
});

test("/notas-fiscais não existe mais e cai no painel", async ({ page }) => {
  await comSessao(page, TITULAR);
  await page.goto("/notas-fiscais");
  await expect(page).toHaveURL(/\/painel$/);
});

test("rota desconhecida leva ao painel", async ({ page }) => {
  await comSessao(page, TITULAR);
  await page.goto("/nada-por-aqui");
  await expect(page).toHaveURL(/\/painel$/);
});
