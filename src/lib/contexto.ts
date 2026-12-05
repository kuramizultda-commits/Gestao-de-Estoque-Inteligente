import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";

export type Perfil = "gestor" | "equipe";

export type Contexto = {
  usuarioId: string;
  nome: string;
  perfil: Perfil;
  estabelecimento: { id: string; nome: string; ehDemo: boolean };
  /** Preenchido quando um desenvolvedor da KuraMizu está numa sessão de suporte. */
  suporte: null | { sessaoId: string; motivo: string; expiraEm: string };
};

/** Sessão do Supabase Auth (claims do JWT), uma vez por requisição. */
export const obterSessao = cache(async () => {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return {
    supabase,
    usuarioId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    aal: claims.aal === "aal2" ? ("aal2" as const) : ("aal1" as const),
  };
});

/** Quem está acessando e em qual estabelecimento. A RLS repete essa decisão no banco. */
export const obterContexto = cache(async (): Promise<Contexto | null> => {
  const sessao = await obterSessao();
  if (!sessao) return null;
  const { supabase, usuarioId } = sessao;

  const { data: usuario } = await supabase
    .from("usuario")
    .select("nome, perfil, ativo, estabelecimento_id")
    .eq("id", usuarioId)
    .maybeSingle();

  if (usuario) {
    if (!usuario.ativo) return null;
    const { data: est } = await supabase
      .from("estabelecimento")
      .select("id, nome, eh_demo, ativo")
      .eq("id", usuario.estabelecimento_id)
      .maybeSingle();
    if (!est?.ativo) return null;
    return {
      usuarioId,
      nome: usuario.nome,
      perfil: usuario.perfil,
      estabelecimento: { id: est.id, nome: est.nome, ehDemo: est.eh_demo },
      suporte: null,
    };
  }

  // Desenvolvedor da plataforma: entra no cliente só por sessão de suporte ativa (aal2).
  if (sessao.aal !== "aal2") return null;
  const { data: sessaoSuporte } = await supabase
    .from("sessao_suporte")
    .select("id, motivo, expira_em, estabelecimento_id")
    .eq("suporte_id", usuarioId)
    .is("encerrada_em", null)
    .gt("expira_em", new Date().toISOString())
    .order("iniciada_em", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!sessaoSuporte) return null;

  const [{ data: est }, { data: suporte }] = await Promise.all([
    supabase
      .from("estabelecimento")
      .select("id, nome, eh_demo")
      .eq("id", sessaoSuporte.estabelecimento_id)
      .maybeSingle(),
    supabase.from("suporte_plataforma").select("nome").eq("usuario_id", usuarioId).maybeSingle(),
  ]);
  if (!est) return null;

  return {
    usuarioId,
    nome: suporte?.nome ?? "Suporte KuraMizu",
    perfil: "gestor",
    estabelecimento: { id: est.id, nome: est.nome, ehDemo: est.eh_demo },
    suporte: { sessaoId: sessaoSuporte.id, motivo: sessaoSuporte.motivo, expiraEm: sessaoSuporte.expira_em },
  };
});

/** Desenvolvedor cadastrado na plataforma (com ou sem segundo fator ainda). */
export const ehDesenvolvedor = cache(async () => {
  const sessao = await obterSessao();
  if (!sessao) return false;
  const { data } = await sessao.supabase
    .from("suporte_plataforma")
    .select("usuario_id")
    .eq("usuario_id", sessao.usuarioId)
    .eq("ativo", true)
    .maybeSingle();
  return Boolean(data);
});

export async function exigirContexto(): Promise<Contexto & { supabase: Awaited<ReturnType<typeof criarClienteServidor>> }> {
  const sessao = await obterSessao();
  if (!sessao) redirect("/login");
  const ctx = await obterContexto();
  if (!ctx) {
    if (await ehDesenvolvedor()) redirect("/suporte");
    redirect("/login?motivo=sem-acesso");
  }
  return { ...ctx, supabase: sessao.supabase };
}

export async function exigirGestor() {
  const ctx = await exigirContexto();
  if (ctx.perfil !== "gestor") redirect("/");
  return ctx;
}
