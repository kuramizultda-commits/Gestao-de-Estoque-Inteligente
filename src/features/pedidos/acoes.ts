"use server";

import { revalidatePath } from "next/cache";
import { falha, traduzirErro, type Resultado } from "@/lib/acoes";
import { exigirGestor } from "@/lib/contexto";

/** RF16: o gestor aprova ou recusa. O banco recusa decisões vindas do suporte. */
export async function decidirPedido(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  if (ctx.suporte) return falha("O suporte não aprova compras. Peça ao gestor do estabelecimento.");
  const pedidoId = String(dados.get("pedido") ?? "");
  const decisao = String(dados.get("decisao") ?? "");
  const observacao = String(dados.get("observacao") ?? "").trim() || null;
  if (decisao !== "aprovado" && decisao !== "recusado") return falha("Decisão inválida.");

  const { error } = await ctx.supabase.from("aprovacao").insert({
    estabelecimento_id: ctx.estabelecimento.id,
    pedido_id: pedidoId,
    decisao,
    observacao,
  });
  if (error) return falha(traduzirErro(error));
  revalidatePath("/", "layout");
  return { ok: true, mensagem: decisao === "aprovado" ? "Pedido aprovado. Registre o recebimento quando chegar." : "Pedido recusado." };
}

/** RF10: entrada no estoque, preço pago e custo atualizados de uma vez (função no banco). */
export async function receberPedido(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const { error } = await ctx.supabase.rpc("receber_pedido", { p_pedido_id: String(dados.get("pedido") ?? "") });
  if (error) return falha(traduzirErro(error));
  revalidatePath("/", "layout");
  return { ok: true, mensagem: "Recebimento registrado. Estoque, preços e custos atualizados." };
}

export async function cancelarPedido(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const { error } = await ctx.supabase.rpc("cancelar_pedido", { p_pedido_id: String(dados.get("pedido") ?? "") });
  if (error) return falha(traduzirErro(error));
  revalidatePath("/", "layout");
  return { ok: true, mensagem: "Pedido cancelado." };
}
