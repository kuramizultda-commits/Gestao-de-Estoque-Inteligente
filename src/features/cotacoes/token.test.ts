import { describe, expect, it } from "vitest";
import { gerarTokenCotacao, hashToken } from "./token";

describe("token de cotação", () => {
  it("é longo, único e o hash tem o formato aceito pelo banco", () => {
    const a = gerarTokenCotacao();
    const b = gerarTokenCotacao();
    expect(a.token).toHaveLength(43);
    expect(a.token).not.toBe(b.token);
    expect(a.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken(a.token)).toBe(a.hash);
  });
});
