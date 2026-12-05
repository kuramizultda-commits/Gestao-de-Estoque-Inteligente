"use server";

import { revalidatePath } from "next/cache";
import { falha, traduzirErro, type Resultado } from "@/lib/acoes";
import { exigirGestor } from "@/lib/contexto";
import { enviarEmail } from "@/lib/email";
import { envioDosPedidos } from "./dados";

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
  return {
    ok: true,
    mensagem: decisao === "aprovado" ? "Pedido aprovado. Agora envie o pedido ao fornecedor." : "Pedido recusado.",
  };
}

/** RF10: entrada no estoque, preço pago e custo atualizados de uma vez (função no banco). */
export async function receberPedido(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const { error } = await ctx.supabase.rpc("receber_pedido", { p_pedido_id: String(dados.get("pedido") ?? "") });
  if (error) return falha(traduzirErro(error));
  revalidatePath("/", "layout");
  return { ok: true, mensagem: "Recebimento registrado. Estoque, preços e custos atualizados." };
}

const canais = ["link", "email", "whatsapp"] as const;

/** O gestor abriu o WhatsApp, o próprio e-mail ou copiou a mensagem: fica registrado quando e por onde. */
export async function registrarEnvioPedido(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  if (ctx.suporte) return falha("O suporte não envia pedidos a fornecedores. Peça ao gestor do estabelecimento.");
  const canal = canais.find((c) => c === dados.get("canal"));
  if (!canal) return falha("Canal inválido.");
  const { error } = await ctx.supabase.rpc("registrar_envio_pedido", {
    p_pedido_id: String(dados.get("pedido") ?? ""),
    p_canal: canal,
  });
  if (error) return falha(traduzirErro(error));
  revalidatePath("/pedidos");
  return { ok: true };
}

/** Envia o pedido confirmado pelo e-mail do sistema. O texto é montado aqui, não vem do navegador. */
export async function enviarPedidoPorEmail(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  if (ctx.suporte) return falha("O suporte não envia pedidos a fornecedores. Peça ao gestor do estabelecimento.");
  const pedidoId = String(dados.get("pedido") ?? "");
  const envio = (await envioDosPedidos(ctx.supabase, ctx.estabelecimento.nome, [pedidoId])).get(pedidoId);
  if (!envio) return falha("Pedido não encontrado.");
  if (!envio.email) return falha("Fornecedor sem e-mail cadastrado.");

  const enviado = await enviarEmail(envio.email, envio.assunto, envio.texto);
  if (!enviado.ok) return falha(enviado.erro ?? "E-mail não enviado.");

  const { error } = await ctx.supabase.rpc("registrar_envio_pedido", { p_pedido_id: pedidoId, p_canal: "email" });
  if (error) return falha(traduzirErro(error));
  revalidatePath("/pedidos");
  return { ok: true, mensagem: `Pedido enviado por e-mail para ${envio.fornecedor}.` };
}

export async function cancelarPedido(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const { error } = await ctx.supabase.rpc("cancelar_pedido", { p_pedido_id: String(dados.get("pedido") ?? "") });
  if (error) return falha(traduzirErro(error));
  revalidatePath("/", "layout");
  return { ok: true, mensagem: "Pedido cancelado." };
}
