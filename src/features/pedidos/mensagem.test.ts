import { describe, expect, it } from "vitest";
import { canalDoPedido, codigoPedido, textoPedido, variacao } from "./mensagem";

describe("textoPedido", () => {
  const base = {
    estabelecimento: "Padaria Pão Dourado",
    fornecedor: "Moinho Bom Grão",
    codigo: "AB12CD34",
    itens: [
      { nome: "Farinha de trigo tipo 1", unidade: "kg", quantidade: 45, preco: 4.1 },
      { nome: "Ovos", unidade: "dúzia", quantidade: 2, preco: 11.5 },
    ],
    frete: 25,
    prazoDias: 2,
    orcamentoEm: "2026-12-04T13:00:00Z",
  };

  it("lista itens, frete, total e prazo", () => {
    const t = textoPedido(base);
    expect(t).toContain("Olá, Moinho Bom Grão.");
    expect(t).toContain("pedido nº AB12CD34");
    expect(t).toContain("enviado em 04/12/2026");
    expect(t).toMatch(/Farinha de trigo tipo 1: 45 kg × R\$\s4,10 = R\$\s184,50/);
    expect(t).toMatch(/Ovos: 2 dúzias × R\$\s11,50 = R\$\s23,00/);
    expect(t).toMatch(/Frete: R\$\s25,00/);
    expect(t).toMatch(/Total: R\$\s232,50/);
    expect(t).toContain("em até 2 dias");
  });

  it("omite frete zero e prazo desconhecido", () => {
    const t = textoPedido({ ...base, frete: 0, prazoDias: null, orcamentoEm: null });
    expect(t).not.toContain("Frete");
    expect(t).not.toContain("Entrega combinada");
    expect(t).toContain("conforme o orçamento:");
  });
});

describe("canalDoPedido", () => {
  const ambos = { whatsapp: "11900000001", email: "a@b.com" };
  it("usa o canal da cotação", () => {
    expect(canalDoPedido("email", "whatsapp", ambos)).toBe("email");
    expect(canalDoPedido("whatsapp", "email", ambos)).toBe("whatsapp");
  });
  it("cotação por link: usa o preferido do cadastro", () => {
    expect(canalDoPedido("link", "email", ambos)).toBe("email");
  });
  it("sem o contato do canal, usa o que existir", () => {
    expect(canalDoPedido("whatsapp", "whatsapp", { whatsapp: null, email: "a@b.com" })).toBe("email");
    expect(canalDoPedido(null, null, { whatsapp: null, email: null })).toBe("link");
  });
});

describe("variacao e código", () => {
  it("compara com o preço escolhido", () => {
    expect(variacao(4.45, 4.1)).toMatchObject({ diferenca: 0.35, sentido: "mais caro" });
    expect(variacao(4.0, 4.1).sentido).toBe("mais barato");
    expect(variacao(4.1, 4.1).sentido).toBe("mesmo preço");
    expect(variacao(4.45, 4.1).percentual).toBeCloseTo(8.54, 1);
  });
  it("gera código curto", () => {
    expect(codigoPedido("ab12cd34-0000-4000-8000-000000000000")).toBe("AB12CD34");
  });
});
