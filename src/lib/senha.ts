import "server-only";
import { randomBytes } from "node:crypto";

/** Senha provisória sem caracteres ambíguos (0/O, 1/l), fácil de ditar na implantação. */
export function senhaProvisoria() {
  const alfabeto = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(randomBytes(12), (b) => alfabeto[b % alfabeto.length]).join("");
}
