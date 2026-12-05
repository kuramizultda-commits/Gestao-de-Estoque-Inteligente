import { describe, expect, it } from "vitest";
import { lerDecimal, lerInteiro, paraCampo } from "./numero";

describe("lerDecimal", () => {
  it("aceita o padrão brasileiro", () => {
    expect(lerDecimal("4,10")).toBe(4.1);
    expect(lerDecimal("1.234,56")).toBe(1234.56);
    expect(lerDecimal("R$ 12,00")).toBe(12);
    expect(lerDecimal("12")).toBe(12);
  });

  it("aceita ponto decimal do teclado do celular", () => {
    expect(lerDecimal("4.1")).toBe(4.1);
    expect(lerDecimal("0.5")).toBe(0.5);
  });

  it("trata vários pontos como milhar", () => {
    expect(lerDecimal("1.234.567")).toBe(1234567);
  });

  it("recusa vazio e texto", () => {
    expect(lerDecimal("")).toBeNull();
    expect(lerDecimal("  ")).toBeNull();
    expect(lerDecimal("abc")).toBeNull();
    expect(lerDecimal("1,2,3")).toBeNull();
    expect(lerDecimal(null)).toBeNull();
  });
});

describe("lerInteiro e paraCampo", () => {
  it("só aceita inteiros", () => {
    expect(lerInteiro("3")).toBe(3);
    expect(lerInteiro("2,5")).toBeNull();
  });

  it("formata para o campo com vírgula", () => {
    expect(paraCampo(4.1)).toBe("4,1");
    expect(paraCampo(null)).toBe("");
  });
});
