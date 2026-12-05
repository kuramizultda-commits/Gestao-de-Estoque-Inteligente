"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { falha, traduzirErro, type Resultado } from "@/lib/acoes";
import { exigirGestor } from "@/lib/contexto";
import { lerDecimal, lerInteiro } from "@/lib/format/numero";

const canais = ["link", "email", "whatsapp"] as const;

/** RF11: cadastro de fornecedor com contato, canal preferido e produtos que fornece. */
export async function salvarFornecedor(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const { supabase } = ctx;
  const est = ctx.estabelecimento.id;

  const idExistente = String(dados.get("id") ?? "") || null;
  const texto = (k: string) => String(dados.get(k) ?? "").trim() || null;
  const nome = texto("nome");
  const email = texto("email");
  const whatsapp = texto("whatsapp");
  const canal = String(dados.get("canal_preferido") ?? "link") as (typeof canais)[number];
  const prazoTexto = texto("prazo_entrega_dias");
  const prazo = prazoTexto ? lerInteiro(prazoTexto) : null;
  const minimoTexto = texto("pedido_minimo");
  const pedidoMinimo = minimoTexto ? lerDecimal(minimoTexto) : null;
  const produtos = dados.getAll("produtos").map(String);

  if (!nome) return falha("Informe o nome do fornecedor.");
  if (!canais.includes(canal)) return falha("Canal inválido.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return falha("E-mail inválido.");
  if (whatsapp && !/^\d{10,13}$/.test(whatsapp.replace(/\D/g, ""))) return falha("WhatsApp inválido: informe DDD e número.");
  if (canal === "email" && !email) return falha("Para o canal e-mail, informe o e-mail.");
  if (canal === "whatsapp" && !whatsapp) return falha("Para o canal WhatsApp, informe o número.");
  if (prazoTexto && (prazo === null || prazo < 0)) return falha("Prazo de entrega inválido (em dias).");
  if (minimoTexto && (pedidoMinimo === null || pedidoMinimo < 0)) return falha("Pedido mínimo inválido.");

  const registro = {
    nome,
    contato_nome: texto("contato_nome"),
    email,
    whatsapp,
    canal_preferido: canal,
    prazo_entrega_dias: prazo,
    pedido_minimo: pedidoMinimo,
  };

  const id = idExistente ?? randomUUID();
  const { error } = idExistente
    ? await supabase.from("fornecedor").update({ ...registro, ativo: dados.get("ativo") === "on" }).eq("id", id)
    : await supabase.from("fornecedor").insert({ ...registro, id, estabelecimento_id: est });
  if (error) return falha(traduzirErro(error));

  const { error: erroLimpar } = await supabase.from("produto_fornecedor").delete().eq("fornecedor_id", id);
  if (erroLimpar) return falha(traduzirErro(erroLimpar));
  if (produtos.length) {
    const { error: erroVinculo } = await supabase
      .from("produto_fornecedor")
      .insert(produtos.map((p) => ({ estabelecimento_id: est, produto_id: p, fornecedor_id: id })));
    if (erroVinculo) return falha(traduzirErro(erroVinculo));
  }

  revalidatePath("/fornecedores");
  redirect(idExistente ? "/fornecedores?salvo=1" : "/fornecedores?criado=1");
}
