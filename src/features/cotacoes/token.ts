import { createHash, randomBytes } from "node:crypto";

/** Token do link do fornecedor: vai na URL; o banco guarda apenas o hash. Vale 7 dias. */
export function gerarTokenCotacao() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
