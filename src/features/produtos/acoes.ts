"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { falha, traduzirErro, type Resultado } from "@/lib/acoes";
import { exigirGestor } from "@/lib/contexto";
import { lerDecimal } from "@/lib/format/numero";
import type { Database } from "@/lib/supabase/database.types";

type InsertMovimentacao = Database["public"]["Tables"]["movimentacao"]["Insert"];

/** RF01: cadastro de produto com mínimo, custo e fornecedores. */
export async function salvarProduto(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const { supabase } = ctx;
  const est = ctx.estabelecimento.id;

  const idExistente = String(dados.get("id") ?? "") || null;
  const nome = String(dados.get("nome") ?? "").trim();
  const unidade = String(dados.get("unidade") ?? "").trim();
  const minimo = lerDecimal(dados.get("estoque_minimo"));
  const custoTexto = String(dados.get("custo") ?? "").trim();
  const custo = custoTexto ? lerDecimal(custoTexto) : null;
  const inicialTexto = String(dados.get("estoque_inicial") ?? "").trim();
  const inicial = inicialTexto ? lerDecimal(inicialTexto) : 0;
  const novaCategoria = String(dados.get("nova_categoria") ?? "").trim();
  let categoriaId = String(dados.get("categoria") ?? "") || null;
  const fornecedores = dados.getAll("fornecedores").map(String);
  const ativo = idExistente ? dados.get("ativo") === "on" : true;

  if (!nome) return falha("Informe o nome do produto.");
  if (!unidade) return falha("Informe a unidade (kg, un, L…).");
  if (minimo === null || minimo < 0) return falha("Informe o estoque mínimo (pode ser 0).");
  if (custoTexto && (custo === null || custo < 0)) return falha("Custo unitário inválido.");
  if (inicial === null || inicial < 0) return falha("Estoque inicial inválido.");

  if (novaCategoria) {
    const { data: existente } = await supabase
      .from("categoria")
      .select("id")
      .eq("estabelecimento_id", est)
      .ilike("nome", novaCategoria)
      .maybeSingle();
    if (existente) {
      categoriaId = existente.id;
    } else {
      const { data: criada, error } = await supabase
        .from("categoria")
        .insert({ estabelecimento_id: est, nome: novaCategoria })
        .select("id")
        .single();
      if (error) return falha(traduzirErro(error));
      categoriaId = criada.id;
    }
  }

  const id = idExistente ?? randomUUID();
  if (idExistente) {
    const { error } = await supabase
      .from("produto")
      .update({ nome, unidade, estoque_minimo: minimo, categoria_id: categoriaId, ativo })
      .eq("id", id);
    if (error) return falha(traduzirErro(error));
  } else {
    const { error } = await supabase
      .from("produto")
      .insert({ id, estabelecimento_id: est, nome, unidade, estoque_minimo: minimo, categoria_id: categoriaId });
    if (error) return falha(traduzirErro(error));
    if (inicial > 0) {
      const { error: erroMov } = await supabase.from("movimentacao").insert({
        estabelecimento_id: est,
        produto_id: id,
        tipo: "entrada",
        quantidade: inicial,
        motivo: "Estoque inicial",
      } as InsertMovimentacao);
      if (erroMov) return falha(traduzirErro(erroMov));
    }
  }

  if (custo !== null) {
    const { data: atual } = await supabase.from("produto_custo").select("custo_unitario").eq("produto_id", id).maybeSingle();
    const { error } = atual
      ? Number(atual.custo_unitario) === custo
        ? { error: null }
        : await supabase
            .from("produto_custo")
            .update({ custo_unitario: custo, atualizado_em: new Date().toISOString() })
            .eq("produto_id", id)
      : await supabase.from("produto_custo").insert({ produto_id: id, estabelecimento_id: est, custo_unitario: custo });
    if (error) return falha(traduzirErro(error));
  }

  const { error: erroLimpar } = await supabase.from("produto_fornecedor").delete().eq("produto_id", id);
  if (erroLimpar) return falha(traduzirErro(erroLimpar));
  if (fornecedores.length) {
    const { error } = await supabase
      .from("produto_fornecedor")
      .insert(fornecedores.map((f) => ({ estabelecimento_id: est, produto_id: id, fornecedor_id: f })));
    if (error) return falha(traduzirErro(error));
  }

  revalidatePath("/", "layout");
  redirect(idExistente ? `/produtos?salvo=${id}` : `/produtos?criado=${id}`);
}
