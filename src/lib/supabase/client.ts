import { createBrowserClient } from "@supabase/ssr";
import { exigirEnvSupabase } from "@/lib/env";
import type { Database } from "./database.types";

/** Cliente do navegador. Respeita a RLS do usuário logado. */
export function criarClienteNavegador() {
  const { url, chave } = exigirEnvSupabase();
  return createBrowserClient<Database>(url, chave);
}
