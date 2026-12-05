import { describe, expect, it } from "vitest";
import { linkWhatsApp } from "./index";

describe("linkWhatsApp", () => {
  it("acrescenta o código do Brasil e codifica a mensagem", () => {
    expect(linkWhatsApp("(11) 98765-4321", "Olá & tchau")).toBe(
      "https://wa.me/5511987654321?text=Ol%C3%A1%20%26%20tchau",
    );
  });

  it("mantém número que já tem o código", () => {
    expect(linkWhatsApp("+55 11 98765-4321", "x")).toContain("wa.me/5511987654321?");
  });

  it("recusa número sem DDD", () => {
    expect(() => linkWhatsApp("98765-4321", "x")).toThrow(/inválido/);
  });
});
