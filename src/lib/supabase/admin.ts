import "server-only";
import { createClient } from "@supabase/supabase-js";
import { exigirEnvSupabase } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Cliente com a chave secreta: IGNORA a RLS.
 * Uso permitido somente em: link público do fornecedor, criação de usuários e implantação
 * pelo suporte. Sempre valide quem pediu antes de usar.
 */
export function criarClienteAdmin() {
  const { url } = exigirEnvSupabase();
  const segredo = process.env.SUPABASE_SECRET_KEY;
  if (!segredo) throw new Error("SUPABASE_SECRET_KEY não configurada.");
  return createClient<Database>(url, segredo, { auth: { persistSession: false, autoRefreshToken: false } });
}
