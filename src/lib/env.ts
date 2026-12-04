// Variáveis NEXT_PUBLIC_ precisam ser referenciadas por extenso para o Next embuti-las.
export function envSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chave) return null;
  return { url, chave };
}

export function exigirEnvSupabase() {
  const env = envSupabase();
  if (!env) throw new Error("Configure o Supabase no .env.local (veja .env.example).");
  return env;
}
