"use server";

import { revalidatePath } from "next/cache";
import { falha, traduzirErro, type Resultado } from "@/lib/acoes";
import { exigirContexto } from "@/lib/contexto";
import { formatarQuantidade } from "@/lib/format";
import { lerDecimal } from "@/lib/format/numero";
import type { Database } from "@/lib/supabase/database.types";

type InsertMovimentacao = Database["public"]["Tables"]["movimentacao"]["Insert"];

const tipos = ["entrada", "saida", "contagem"] as const;
type Tipo = (typeof tipos)[number];

/** RF02/RF03: entrada, saída ou contagem. O saldo é atualizado pelo banco (trigger). */
export async function movimentar(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirContexto();
  const produtoId = String(dados.get("produto") ?? "");
  const tipo = String(dados.get("tipo") ?? "") as Tipo;
  const quantidade = lerDecimal(dados.get("quantidade"));
  const motivo = String(dados.get("motivo") ?? "").trim();

  if (!produtoId) return falha("Escolha o produto.");
  if (!tipos.includes(tipo)) return falha("Escolha entrada, saída ou contagem.");
  if (quantidade === null || quantidade < 0 || (tipo !== "contagem" && quantidade === 0)) {
    return falha("Informe uma quantidade válida.");
  }
  if (!motivo) return falha("Informe o motivo.");

  const { data: produto } = await ctx.supabase
    .from("produto")
    .select("nome, unidade")
    .eq("id", produtoId)
    .maybeSingle();
  if (!produto) return falha("Produto não encontrado.");

  if (tipo === "contagem") {
    const { data, error } = await ctx.supabase.rpc("registrar_contagem", {
      p_produto_id: produtoId,
      p_quantidade_contada: quantidade,
      p_motivo: motivo,
    });
    if (error) return falha(traduzirErro(error));
    revalidar(produtoId);
    return {
      ok: true,
      mensagem: data
        ? `Contagem registrada. ${produto.nome}: ${formatarQuantidade(quantidade, produto.unidade)}.`
        : `Contagem confere com o saldo de ${produto.nome}. Nada a ajustar.`,
    };
  }

  // Sem .select(): a equipe registra, mas não lê o histórico (RLS).
  // Os saldos anterior e posterior são preenchidos pelo trigger e não podem vir da API.
  const { error } = await ctx.supabase.from("movimentacao").insert({
    estabelecimento_id: ctx.estabelecimento.id,
    produto_id: produtoId,
    tipo,
    quantidade,
    motivo,
  } as InsertMovimentacao);
  if (error) return falha(traduzirErro(error));
  revalidar(produtoId);
  return {
    ok: true,
    mensagem: `${tipo === "entrada" ? "Entrada" : "Saída"} registrada: ${formatarQuantidade(quantidade, produto.unidade)} de ${produto.nome}.`,
  };
}

/** RF05: pedido de reposição feito por qualquer pessoa da equipe. */
export async function solicitarReposicao(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirContexto();
  const produtoId = String(dados.get("produto") ?? "");
  const quantidadeTexto = String(dados.get("quantidade") ?? "").trim();
  const quantidade = quantidadeTexto ? lerDecimal(quantidadeTexto) : null;
  const observacao = String(dados.get("observacao") ?? "").trim() || null;
  if (!produtoId) return falha("Escolha o produto.");
  if (quantidadeTexto && (quantidade === null || quantidade <= 0)) return falha("Quantidade inválida.");

  const { data: aberta } = await ctx.supabase
    .from("solicitacao_reposicao")
    .select("id")
    .eq("produto_id", produtoId)
    .eq("status", "aberta")
    .limit(1)
    .maybeSingle();
  if (aberta) return falha("Já existe uma solicitação aberta para este produto.");

  const { error } = await ctx.supabase.from("solicitacao_reposicao").insert({
    estabelecimento_id: ctx.estabelecimento.id,
    produto_id: produtoId,
    quantidade_sugerida: quantidade,
    observacao,
  });
  if (error) return falha(traduzirErro(error));
  revalidatePath("/", "layout");
  return { ok: true, mensagem: "Solicitação enviada ao gestor." };
}

export async function resolverSolicitacao(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirContexto();
  if (ctx.perfil !== "gestor") return falha("Somente o gestor resolve solicitações.");
  const id = String(dados.get("id") ?? "");
  const status = String(dados.get("status") ?? "");
  if (status !== "atendida" && status !== "recusada") return falha("Ação inválida.");
  const { error } = await ctx.supabase.from("solicitacao_reposicao").update({ status }).eq("id", id);
  if (error) return falha(traduzirErro(error));
  revalidatePath("/", "layout");
  return { ok: true, mensagem: status === "atendida" ? "Solicitação marcada como atendida." : "Solicitação recusada." };
}

function revalidar(produtoId: string) {
  revalidatePath("/", "layout");
  revalidatePath(`/estoque/${produtoId}`);
}
