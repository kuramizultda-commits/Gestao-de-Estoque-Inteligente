"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { falha, traduzirErro, type Resultado } from "@/lib/acoes";
import { exigirGestor } from "@/lib/contexto";
import { enviarEmail, textoCotacao } from "@/lib/email";
import { lerDecimal } from "@/lib/format/numero";
import { linkWhatsApp } from "@/lib/whatsapp";
import { gerarTokenCotacao, hashToken } from "./token";

export type LinkFornecedor = {
  cotacaoFornecedorId: string;
  fornecedor: string;
  canal: "link" | "email" | "whatsapp";
  url: string;
  whatsapp: string | null;
  email: string | null;
};

/** Endereço público: o mesmo domínio em que o gestor está (produção, preview ou local). */
async function urlBase() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host) return `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

function mensagemWhatsApp(estabelecimento: string, fornecedor: string, url: string) {
  return `Olá, ${fornecedor}. ${estabelecimento} solicita um orçamento. Informe preços, frete e prazo por este link (vale 7 dias): ${url}`;
}

function montarLink(
  base: string,
  estabelecimento: string,
  cf: { id: string; canal: LinkFornecedor["canal"] },
  f: { nome: string; whatsapp: string | null; email: string | null },
  token: string,
): LinkFornecedor {
  const url = `${base}/cotacao/${token}`;
  let whatsapp: string | null = null;
  if (f.whatsapp) {
    try {
      whatsapp = linkWhatsApp(f.whatsapp, mensagemWhatsApp(estabelecimento, f.nome, url));
    } catch {
      whatsapp = null;
    }
  }
  return { cotacaoFornecedorId: cf.id, fornecedor: f.nome, canal: cf.canal, url, whatsapp, email: f.email };
}

/** RF12/RF13: cria a cotação e um link exclusivo por fornecedor (o banco guarda só o hash). */
export async function criarCotacao(
  _: Resultado<unknown>,
  dados: FormData,
): Promise<Resultado<{ cotacaoId: string; links: LinkFornecedor[] }>> {
  const ctx = await exigirGestor();
  const { supabase } = ctx;
  const est = ctx.estabelecimento.id;

  const produtos = [...new Set(dados.getAll("produtos").map(String))];
  const fornecedores = [...new Set(dados.getAll("fornecedores").map(String))];
  if (produtos.length === 0) return falha("Inclua pelo menos um produto.");
  if (fornecedores.length === 0) return falha("Escolha pelo menos um fornecedor.");

  const itens: { produto_id: string; quantidade: number }[] = [];
  for (const p of produtos) {
    const q = lerDecimal(dados.get(`quantidade_${p}`));
    if (q === null || q <= 0) return falha("Informe a quantidade de todos os itens.");
    itens.push({ produto_id: p, quantidade: q });
  }

  const { data: listaFornecedores } = await supabase
    .from("fornecedor")
    .select("id, nome, whatsapp, email, canal_preferido")
    .in("id", fornecedores);
  if (!listaFornecedores?.length) return falha("Fornecedores não encontrados.");

  const cotacaoId = randomUUID();
  const { error: e1 } = await supabase.from("cotacao").insert({ id: cotacaoId, estabelecimento_id: est });
  if (e1) return falha(traduzirErro(e1));

  const { error: e2 } = await supabase
    .from("item_cotacao")
    .insert(itens.map((i) => ({ ...i, estabelecimento_id: est, cotacao_id: cotacaoId })));
  if (e2) return falha(traduzirErro(e2));

  const base = await urlBase();
  const links: LinkFornecedor[] = [];
  const registros = listaFornecedores.map((f) => {
    const { token, hash } = gerarTokenCotacao();
    const id = randomUUID();
    links.push(montarLink(base, ctx.estabelecimento.nome, { id, canal: f.canal_preferido }, f, token));
    return { id, estabelecimento_id: est, cotacao_id: cotacaoId, fornecedor_id: f.id, token_hash: hash, canal: f.canal_preferido };
  });
  const { error: e3 } = await supabase.from("cotacao_fornecedor").insert(registros);
  if (e3) return falha(traduzirErro(e3));

  const { error: e4 } = await supabase.from("cotacao").update({ status: "enviada" }).eq("id", cotacaoId);
  if (e4) return falha(traduzirErro(e4));

  revalidatePath("/", "layout");
  return { ok: true, mensagem: "Cotação criada. Envie os links aos fornecedores.", dados: { cotacaoId, links } };
}

const canais = ["link", "email", "whatsapp"] as const;

/** Guarda quando e por qual canal o link saiu: o pedido volta ao fornecedor pelo mesmo caminho. */
export async function marcarEnviado(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const id = String(dados.get("cotacao_fornecedor") ?? "");
  const canal = canais.find((c) => c === dados.get("canal"));
  const agora = new Date().toISOString();
  const { error } = await ctx.supabase.from("cotacao_fornecedor").update({ enviado_em: agora }).eq("id", id).is("enviado_em", null);
  if (error) return falha(traduzirErro(error));
  // Copiar o link não apaga um envio por WhatsApp ou e-mail já registrado.
  if (canal && canal !== "link") {
    const { error: e2 } = await ctx.supabase.from("cotacao_fornecedor").update({ canal }).eq("id", id);
    if (e2) return falha(traduzirErro(e2));
  }
  revalidatePath("/cotacoes", "layout");
  return { ok: true };
}

export async function enviarEmailCotacao(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const id = String(dados.get("cotacao_fornecedor") ?? "");
  const url = String(dados.get("url") ?? "");
  const token = url.split("/cotacao/")[1] ?? "";

  const { data: cf } = await ctx.supabase
    .from("cotacao_fornecedor")
    .select("id, token_hash, fornecedor(nome, email)")
    .eq("id", id)
    .maybeSingle();
  if (!cf || !token || hashToken(token) !== cf.token_hash) return falha("Link inválido para este fornecedor.");
  if (!cf.fornecedor?.email) return falha("Fornecedor sem e-mail cadastrado.");

  const envio = await enviarEmail(
    cf.fornecedor.email,
    `Pedido de orçamento: ${ctx.estabelecimento.nome}`,
    textoCotacao(ctx.estabelecimento.nome, cf.fornecedor.nome, url),
  );
  if (!envio.ok) return falha(envio.erro ?? "E-mail não enviado.");

  await ctx.supabase.from("cotacao_fornecedor").update({ enviado_em: new Date().toISOString() }).eq("id", id).is("enviado_em", null);
  await ctx.supabase.from("cotacao_fornecedor").update({ canal: "email" }).eq("id", id);
  revalidatePath("/cotacoes", "layout");
  return { ok: true, mensagem: `E-mail enviado para ${cf.fornecedor.nome}.` };
}

/** RNF07: link vencido ou perdido. Gera outro token e mais 7 dias; o antigo deixa de valer. */
export async function renovarLink(_: Resultado<unknown>, dados: FormData): Promise<Resultado<LinkFornecedor>> {
  const ctx = await exigirGestor();
  const id = String(dados.get("cotacao_fornecedor") ?? "");
  const { data: cf } = await ctx.supabase
    .from("cotacao_fornecedor")
    .select("id, canal, fornecedor(nome, whatsapp, email)")
    .eq("id", id)
    .maybeSingle();
  if (!cf?.fornecedor) return falha("Fornecedor não encontrado nesta cotação.");

  const { token, hash } = gerarTokenCotacao();
  const { error } = await ctx.supabase.rpc("renovar_link_cotacao", { p_cotacao_fornecedor_id: id, p_token_hash: hash });
  if (error) return falha(traduzirErro(error));

  revalidatePath("/cotacoes", "layout");
  return {
    ok: true,
    mensagem: "Novo link gerado. O anterior deixou de valer.",
    dados: montarLink(await urlBase(), ctx.estabelecimento.nome, cf, cf.fornecedor, token),
  };
}

/** RF15: transforma a escolha por item em um pedido por fornecedor, para aprovação. */
export async function gerarPedidos(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const { supabase } = ctx;
  const est = ctx.estabelecimento.id;
  const cotacaoId = String(dados.get("cotacao") ?? "");

  const { data: cotacao } = await supabase.from("cotacao").select("id, status").eq("id", cotacaoId).maybeSingle();
  if (!cotacao) return falha("Cotação não encontrada.");
  if (cotacao.status !== "enviada") return falha("Esta cotação já foi encerrada.");

  const [{ data: itens }, { data: respostas }, { data: precos }] = await Promise.all([
    supabase.from("item_cotacao").select("id, produto_id, quantidade").eq("cotacao_id", cotacaoId),
    supabase.from("resposta_fornecedor").select("id, frete, cotacao_fornecedor(fornecedor_id)").eq("cotacao_id", cotacaoId),
    supabase.from("item_resposta").select("resposta_id, item_cotacao_id, preco_unitario").eq("cotacao_id", cotacaoId),
  ]);

  const respostaPorFornecedor = new Map(
    (respostas ?? []).filter((r) => r.cotacao_fornecedor).map((r) => [r.cotacao_fornecedor!.fornecedor_id, r]),
  );
  const grupos = new Map<string, { produto_id: string; quantidade: number; preco_unitario: number }[]>();

  for (const item of itens ?? []) {
    const fornecedorId = String(dados.get(`escolha_${item.id}`) ?? "");
    if (!fornecedorId) continue;
    const resposta = respostaPorFornecedor.get(fornecedorId);
    const preco = (precos ?? []).find((p) => p.resposta_id === resposta?.id && p.item_cotacao_id === item.id)?.preco_unitario;
    if (!resposta || preco === null || preco === undefined) return falha("Há item marcado para um fornecedor que não cotou esse item.");
    const lista = grupos.get(fornecedorId) ?? [];
    lista.push({ produto_id: item.produto_id, quantidade: Number(item.quantidade), preco_unitario: Number(preco) });
    grupos.set(fornecedorId, lista);
  }
  if (grupos.size === 0) return falha("Escolha o fornecedor de pelo menos um item.");

  for (const [fornecedorId, linhas] of grupos) {
    const pedidoId = randomUUID();
    const { error } = await supabase.from("pedido").insert({
      id: pedidoId,
      estabelecimento_id: est,
      cotacao_id: cotacaoId,
      fornecedor_id: fornecedorId,
      frete: Number(respostaPorFornecedor.get(fornecedorId)?.frete ?? 0),
    });
    if (error) return falha(traduzirErro(error));
    const { error: erroItens } = await supabase
      .from("item_pedido")
      .insert(linhas.map((l) => ({ ...l, estabelecimento_id: est, pedido_id: pedidoId })));
    if (erroItens) return falha(traduzirErro(erroItens));
  }

  await supabase.from("cotacao").update({ status: "encerrada" }).eq("id", cotacaoId);
  revalidatePath("/", "layout");
  redirect(`/pedidos?gerados=${grupos.size}`);
}

export async function mudarStatusCotacao(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const id = String(dados.get("cotacao") ?? "");
  const status = String(dados.get("status") ?? "");
  if (status !== "encerrada" && status !== "cancelada") return falha("Ação inválida.");
  const { error } = await ctx.supabase.from("cotacao").update({ status }).eq("id", id).eq("status", "enviada");
  if (error) return falha(traduzirErro(error));
  revalidatePath("/", "layout");
  return { ok: true, mensagem: status === "encerrada" ? "Cotação encerrada." : "Cotação cancelada." };
}
