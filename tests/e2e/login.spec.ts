import { expect, test } from "@playwright/test";

test("a tela de login abre", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
});
