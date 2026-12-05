import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const raiz = join(process.cwd(), "supabase");

export const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;

/** Postgres embarcado com a imitação mínima do Supabase e todas as migrations aplicadas. */
export async function criarBanco() {
  const db = new PGlite();
  await db.exec(readFileSync(join(raiz, "tests", "ambiente-supabase.sql"), "utf8"));
  const pasta = join(raiz, "migrations");
  for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(join(pasta, arquivo), "utf8"));
  }
  return db;
}

type Papel = "anon" | "authenticated" | "service_role";

/** Executa SQL como a API do Supabase faria: papel, usuário logado e nível de autenticação. */
export async function como<T = Record<string, unknown>>(
  db: PGlite,
  usuario: string | null,
  sql: string,
  opcoes: { aal?: "aal1" | "aal2"; papel?: Papel; params?: unknown[] } = {},
): Promise<T[]> {
  const papel = opcoes.papel ?? (usuario ? "authenticated" : "anon");
  return db.transaction(async (tx) => {
    const claims = usuario ? JSON.stringify({ sub: usuario, aal: opcoes.aal ?? "aal1" }) : "";
    await tx.query("select set_config('request.jwt.claims', $1, true)", [claims]);
    await tx.exec(`set local role ${papel}`);
    return (await tx.query<T>(sql, opcoes.params)).rows;
  });
}
