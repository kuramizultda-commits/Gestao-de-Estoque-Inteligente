import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { exigirEnvSupabase } from "@/lib/env";
import type { Database } from "./database.types";

/** Cliente do servidor com a sessão do usuário. Respeita a RLS. */
export async function criarClienteServidor() {
  const { url, chave } = exigirEnvSupabase();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, chave, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(lista) {
        try {
          for (const { name, value, options } of lista) cookieStore.set(name, value, options);
        } catch {
          // Server Components não gravam cookies; o proxy.ts renova a sessão.
        }
      },
    },
  });
}
