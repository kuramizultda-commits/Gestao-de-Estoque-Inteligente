import "server-only";
import { createClient } from "@supabase/supabase-js";
import { exigirEnvSupabase } from "@/lib/env";

/**
 * Cliente com a chave secreta: IGNORA a RLS.
 * Uso permitido somente em: link público do fornecedor, convite de usuários e carga de
 * demonstração. Sempre valide quem pediu antes de usar.
 */
export function criarClienteAdmin() {
  const { url } = exigirEnvSupabase();
  const segredo = process.env.SUPABASE_SECRET_KEY;
  if (!segredo) throw new Error("SUPABASE_SECRET_KEY não configurada.");
  return createClient(url, segredo, { auth: { persistSession: false, autoRefreshToken: false } });
}
