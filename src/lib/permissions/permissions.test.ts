import { describe, expect, it } from "vitest";
import { pode } from "./index";
import { ehRotaPublica } from "./rotas";

describe("pode", () => {
  it("equipe opera o estoque, sem valores e sem aprovação (RF22)", () => {
    expect(pode("equipe", "estoque.movimentar")).toBe(true);
    expect(pode("equipe", "reposicao.solicitar")).toBe(true);
    expect(pode("equipe", "valores.ver")).toBe(false);
    expect(pode("equipe", "pedido.aprovar")).toBe(false);
  });

  it("fornecedor só responde cotação", () => {
    expect(pode("fornecedor", "cotacao.responder")).toBe(true);
    expect(pode("fornecedor", "estoque.consultar")).toBe(false);
  });
});

describe("ehRotaPublica", () => {
  it("libera login e link do fornecedor", () => {
    expect(ehRotaPublica("/login")).toBe(true);
    expect(ehRotaPublica("/cotacao/abc123")).toBe(true);
  });

  it("protege a área logada, inclusive a lista de cotações", () => {
    for (const rota of ["/", "/cotacoes", "/cotacoes/1", "/cotacao", "/cotacao/a/b", "/suporte"]) {
      expect(ehRotaPublica(rota)).toBe(false);
    }
  });
});
