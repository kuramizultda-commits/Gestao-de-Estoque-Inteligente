import { createBrowserClient } from "@supabase/ssr";
import { exigirEnvSupabase } from "@/lib/env";

/** Cliente do navegador. Respeita a RLS do usuário logado. */
export function criarClienteNavegador() {
  const { url, chave } = exigirEnvSupabase();
  return createBrowserClient(url, chave);
}
