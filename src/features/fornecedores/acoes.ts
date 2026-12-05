"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { falha, traduzirErro, type Resultado } from "@/lib/acoes";
import { exigirGestor } from "@/lib/contexto";
import { lerDecimal, lerInteiro } from "@/lib/format/numero";

const canais = ["link", "email", "whatsapp"] as const;

/**
 * RF06/RF07: cadastro de fornecedor com contato, canal preferido e produtos que fornece.
 * Regras (também garantidas no banco): pelo menos um contato; fornecedor ativo com pelo menos 1 produto.
 */
export async function salvarFornecedor(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const { supabase } = ctx;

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
  const produtos = [...new Set(dados.getAll("produtos").map(String))];
  const ativo = dados.get("ativo") === "on";

  if (!nome) return falha("Informe o nome do fornecedor.");
  if (!email && !whatsapp) return falha("Informe pelo menos um contato: e-mail ou WhatsApp.");
  if (!canais.includes(canal)) return falha("Canal inválido.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return falha("E-mail inválido.");
  if (whatsapp && !/^\d{10,13}$/.test(whatsapp.replace(/\D/g, ""))) return falha("WhatsApp inválido: informe DDD e número.");
  if (canal === "email" && !email) return falha("Para o canal e-mail, informe o e-mail.");
  if (canal === "whatsapp" && !whatsapp) return falha("Para o canal WhatsApp, informe o número.");
  if (prazoTexto && (prazo === null || prazo < 0)) return falha("Prazo de entrega inválido (em dias).");
  if (minimoTexto && (pedidoMinimo === null || pedidoMinimo < 0)) return falha("Pedido mínimo inválido.");
  if (ativo && produtos.length === 0) {
    return falha("Fornecedor ativo precisa de pelo menos 1 produto. Marque os produtos que ele fornece ou desmarque \"Fornecedor ativo\".");
  }

  const { error } = await supabase.rpc("salvar_fornecedor", {
    p_id: idExistente,
    p_estabelecimento_id: ctx.estabelecimento.id,
    p_dados: {
      nome,
      contato_nome: texto("contato_nome"),
      email,
      whatsapp,
      canal_preferido: canal,
      prazo_entrega_dias: prazo,
      pedido_minimo: pedidoMinimo,
      ativo,
    },
    p_produtos: produtos,
  });
  if (error) return falha(traduzirErro(error));

  revalidatePath("/", "layout");
  redirect(idExistente ? "/fornecedores?salvo=1" : "/fornecedores?criado=1");
}
