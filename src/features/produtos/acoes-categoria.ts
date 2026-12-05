"use server";

import { revalidatePath } from "next/cache";
import { falha, traduzirErro, type Resultado } from "@/lib/acoes";
import { exigirGestor } from "@/lib/contexto";

const mesmaPalavra = (a: string, b: string) => a.localeCompare(b, "pt-BR", { sensitivity: "base" }) === 0;

async function nomeLivre(supabase: Awaited<ReturnType<typeof exigirGestor>>["supabase"], est: string, nome: string, ignorar?: string) {
  const { data } = await supabase.from("categoria").select("id, nome").eq("estabelecimento_id", est);
  return !(data ?? []).some((c) => c.id !== ignorar && mesmaPalavra(c.nome, nome));
}

export async function criarCategoria(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const nome = String(dados.get("nome") ?? "").trim();
  if (!nome) return falha("Informe o nome da categoria.");
  if (!(await nomeLivre(ctx.supabase, ctx.estabelecimento.id, nome))) return falha("Já existe uma categoria com esse nome.");

  const { error } = await ctx.supabase.from("categoria").insert({ estabelecimento_id: ctx.estabelecimento.id, nome });
  if (error) return falha(traduzirErro(error));
  revalidatePath("/", "layout");
  return { ok: true, mensagem: `Categoria "${nome}" criada.` };
}

export async function renomearCategoria(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const id = String(dados.get("id") ?? "");
  const nome = String(dados.get("nome") ?? "").trim();
  if (!id) return falha("Categoria não encontrada.");
  if (!nome) return falha("Informe o novo nome.");
  if (!(await nomeLivre(ctx.supabase, ctx.estabelecimento.id, nome, id))) return falha("Já existe uma categoria com esse nome.");

  const { error } = await ctx.supabase.from("categoria").update({ nome }).eq("id", id);
  if (error) return falha(traduzirErro(error));
  revalidatePath("/", "layout");
  return { ok: true, mensagem: "Categoria renomeada." };
}

/** Exclui a categoria; os produtos dela ficam "Sem categoria" (nada do histórico se perde). */
export async function excluirCategoria(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const id = String(dados.get("id") ?? "");
  if (!id) return falha("Categoria não encontrada.");

  const { error: erroProdutos } = await ctx.supabase.from("produto").update({ categoria_id: null }).eq("categoria_id", id);
  if (erroProdutos) return falha(traduzirErro(erroProdutos));
  const { error } = await ctx.supabase.from("categoria").delete().eq("id", id);
  if (error) return falha(traduzirErro(error));
  revalidatePath("/", "layout");
  return { ok: true, mensagem: "Categoria excluída." };
}
