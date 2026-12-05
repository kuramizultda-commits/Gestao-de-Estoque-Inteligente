import { describe, expect, it } from "vitest";
import { formatarData, formatarMoeda, formatarQuantidade } from "./index";

describe("formatação pt-BR", () => {
  it("moeda", () => expect(formatarMoeda(1234.5).replace(/\s/g, " ")).toBe("R$ 1.234,50"));
  it("quantidade", () => expect(formatarQuantidade(7.5, "kg")).toBe("7,5 kg"));
  it("unidade por extenso no plural", () => {
    expect(formatarQuantidade(4, "dúzia")).toBe("4 dúzias");
    expect(formatarQuantidade(1, "dúzia")).toBe("1 dúzia");
    expect(formatarQuantidade(3, "un")).toBe("3 un");
    expect(formatarQuantidade(2, "pct")).toBe("2 pct");
  });
  it("data no fuso de São Paulo", () => expect(formatarData("2026-12-04T02:00:00Z")).toBe("03/12/2026"));
});
