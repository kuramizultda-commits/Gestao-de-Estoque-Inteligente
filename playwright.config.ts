import { defineConfig, devices } from "@playwright/test";

// RNF01: todo fluxo é testado em celular, tablet e notebook.
export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL: "http://localhost:3000", locale: "pt-BR", timezoneId: "America/Sao_Paulo" },
  projects: [
    { name: "celular", use: { ...devices["Pixel 7"] } },
    { name: "celular-safari", use: { ...devices["iPhone 14"] } },
    { name: "tablet", use: { ...devices["iPad (gen 7)"] } },
    { name: "notebook", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: { command: "npm run dev", url: "http://localhost:3000/login", reuseExistingServer: true },
});
