"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { falha, traduzirErro, type Resultado } from "@/lib/acoes";
import { exigirGestor } from "@/lib/contexto";
import { lerDecimal } from "@/lib/format/numero";
import type { Database } from "@/lib/supabase/database.types";
import { VALORES_UNIDADE } from "./unidades";

type InsertMovimentacao = Database["public"]["Tables"]["movimentacao"]["Insert"];

const mesmaPalavra = (a: string, b: string) => a.localeCompare(b, "pt-BR", { sensitivity: "base" }) === 0;

/** RF05/RF07: cadastro de produto com unidade, local, mínimo, custo e fornecedores. */
export async function salvarProduto(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const { supabase } = ctx;
  const est = ctx.estabelecimento.id;

  const idExistente = String(dados.get("id") ?? "") || null;
  const nome = String(dados.get("nome") ?? "").trim();
  const unidade = String(dados.get("unidade") ?? "").trim();
  const local = String(dados.get("local") ?? "").trim() || null;
  const minimo = lerDecimal(dados.get("estoque_minimo"));
  const custoTexto = String(dados.get("custo") ?? "").trim();
  const custo = custoTexto ? lerDecimal(custoTexto) : null;
  const inicialTexto = String(dados.get("estoque_inicial") ?? "").trim();
  const inicial = inicialTexto ? lerDecimal(inicialTexto) : 0;
  const novaCategoria = String(dados.get("nova_categoria") ?? "").trim();
  let categoriaId = String(dados.get("categoria") ?? "") || null;
  const desejados = new Set(dados.getAll("fornecedores").map(String));
  const exibidos = new Set(dados.getAll("fornecedores_exibidos").map(String));
  const ativo = idExistente ? dados.get("ativo") === "on" : true;

  if (!nome) return falha("Informe o nome do produto.");
  if (!unidade) return falha("Escolha a unidade (kg, un, L…).");
  if (!idExistente && !VALORES_UNIDADE.includes(unidade)) return falha("Escolha a unidade na lista.");
  if (minimo === null || minimo < 0) return falha("Informe o estoque mínimo (pode ser 0).");
  if (custoTexto && (custo === null || custo < 0)) return falha("Custo unitário inválido.");
  if (inicial === null || inicial < 0) return falha("Estoque inicial inválido.");

  // Vínculos com fornecedores: só muda o que foi marcado ou desmarcado entre os exibidos.
  let remover: string[] = [];
  let adicionar = [...desejados];
  if (idExistente) {
    const [{ data: atual }, { data: vinculos }] = await Promise.all([
      supabase.from("produto").select("unidade").eq("id", idExistente).maybeSingle(),
      supabase.from("produto_fornecedor").select("fornecedor_id").eq("produto_id", idExistente),
    ]);
    if (!atual) return falha("Produto não encontrado.");
    if (unidade !== atual.unidade && !VALORES_UNIDADE.includes(unidade)) return falha("Escolha a unidade na lista.");
    const atuais = new Set((vinculos ?? []).map((v) => v.fornecedor_id));
    remover = [...atuais].filter((f) => exibidos.has(f) && !desejados.has(f));
    adicionar = [...desejados].filter((f) => !atuais.has(f));

    // Fornecedor ativo não pode ficar sem nenhum produto (regra também garantida no banco).
    if (remover.length) {
      const { data: afetados } = await supabase
        .from("fornecedor")
        .select("nome, ativo, produto_fornecedor(produto_id)")
        .in("id", remover);
      const orfao = (afetados ?? []).find((f) => f.ativo && f.produto_fornecedor.every((v) => v.produto_id === idExistente));
      if (orfao) {
        return falha(
          `O fornecedor "${orfao.nome}" só fornece este produto e ficaria ativo sem produtos. Associe outro produto a ele ou desative-o antes.`,
        );
      }
      const { error } = await supabase.from("produto_fornecedor").delete().eq("produto_id", idExistente).in("fornecedor_id", remover);
      if (error) return falha(traduzirErro(error));
    }
  }

  if (novaCategoria) {
    const { data: categorias } = await supabase.from("categoria").select("id, nome").eq("estabelecimento_id", est);
    const existente = (categorias ?? []).find((c) => mesmaPalavra(c.nome, novaCategoria));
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
      .update({ nome, unidade, local, estoque_minimo: minimo, categoria_id: categoriaId, ativo })
      .eq("id", id);
    if (error) return falha(traduzirErro(error));
  } else {
    const { error } = await supabase
      .from("produto")
      .insert({ id, estabelecimento_id: est, nome, unidade, local, estoque_minimo: minimo, categoria_id: categoriaId });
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

  if (adicionar.length) {
    const { error } = await supabase
      .from("produto_fornecedor")
      .insert(adicionar.map((f) => ({ estabelecimento_id: est, produto_id: id, fornecedor_id: f })));
    if (error) return falha(traduzirErro(error));
  }

  revalidatePath("/", "layout");
  redirect(idExistente ? `/produtos?salvo=${id}` : `/produtos?criado=${id}`);
}
