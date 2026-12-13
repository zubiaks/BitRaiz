import { expect, test, type Page } from "@playwright/test";

/**
 * Marca o consentimento de cookies como já decidido.
 *
 * Sem isto o aviso de cookies fica por cima do conteúdo e interceta os
 * cliques. Só passava no projeto desktop porque a página é mais alta; em
 * mobile o botão fica debaixo do banner.
 */
async function skipCookieBanner(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "bitraiz-cookie-consent-v1",
      JSON.stringify({
        version: "1.0",
        necessary: true,
        preferences: false,
        analytics: false,
        decidedAt: "2026-12-11",
      }),
    );
  });
}

test("navega pelos módulos principais", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Aprende a base." }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Wiki", exact: true }).first().click();
  await expect(page).toHaveURL(/\/wiki$/);
  await expect(
    page.getByRole("heading", { name: "Aprender informática por camadas" }),
  ).toBeVisible();

  await page.goto("/laboratorios");
  await expect(
    page.getByRole("heading", { name: "Experimenta. Valida. Evolui." }),
  ).toBeVisible();
  await expect(page.getByText("Percursos disponíveis")).toBeVisible();
});

test("guarda um favorito no browser", async ({ page }) => {
  await skipCookieBanner(page);
  await page.goto("/wiki/linux/comandos-essenciais-linux");
  const button = page.getByRole("button", { name: /Guardar/i });
  await expect(button).toBeVisible();
  await button.click();

  await page.goto("/meu-espaco");
  await expect(
    page.getByText("comandos-essenciais-linux").first(),
  ).toBeVisible();

  await page.reload();
  await expect(
    page.getByText("comandos-essenciais-linux").first(),
  ).toBeVisible();
});

test("tema claro persiste depois de recarregar", async ({ page, isMobile }) => {
  await skipCookieBanner(page);
  await page.goto("/");

  if (isMobile) {
    await page.getByRole("button", { name: "Abrir menu" }).click();
    await page
      .getByRole("navigation", {
        name: "Navegação principal (menu)",
      })
      .getByText("Claro", { exact: true })
      .click();
  } else {
    await page.getByText("Claro", { exact: true }).first().click();
  }

  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect
    .poll(() =>
      page.evaluate(() => window.localStorage.getItem("bitraiz:theme")),
    )
    .toBe("light");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("menu móvel abre a navegação principal", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Só aplicável ao projeto mobile");

  await skipCookieBanner(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir menu" }).click();
  const menu = page.getByRole("navigation", {
    name: "Navegação principal (menu)",
  });
  await expect(menu).toBeVisible();
  await expect(
    menu.getByRole("link", { name: "Laboratórios", exact: true }),
  ).toBeVisible();
});

test("marca um artigo como lido e persiste", async ({ page }) => {
  await skipCookieBanner(page);
  await page.goto("/wiki/linux/comandos-essenciais-linux");

  const button = page.getByRole("button", { name: /Marcar como lido/i });
  await expect(button).toBeVisible();
  await button.click();

  await expect(page.getByRole("button", { name: /^Lido/i })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("button", { name: /^Lido/i })).toBeVisible();

  // O resumo do percurso vive na página inicial.
  await page.goto("/");
  await expect(page.getByText(/1 artigo lido/)).toBeVisible();
});

test("responde com cabeçalhos de segurança essenciais", async ({ page }) => {
  const response = await page.goto("/");
  expect(response).not.toBeNull();

  const headers = response!.headers();
  expect(headers["content-security-policy"]).toContain("default-src 'self'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("camera=()");
});
