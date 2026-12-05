import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CabecalhoPagina } from "@/components/pagina";
import { listarCategorias } from "@/features/estoque/dados";
import { FormProduto } from "@/features/produtos/form-produto";
import { exigirGestor } from "@/lib/contexto";

export const metadata: Metadata = { title: "Editar produto" };

export default async function PaginaEditarProduto({ params }: { params: Promise<{ produtoId: string }> }) {
  const { produtoId } = await params;
  const ctx = await exigirGestor();
  const { supabase } = ctx;
  const [{ data: produto }, { data: custo }, { data: vinculos }, categorias, { data: fornecedores }] = await Promise.all([
    supabase.from("produto").select("id, nome, unidade, estoque_minimo, categoria_id, ativo").eq("id", produtoId).maybeSingle(),
    supabase.from("produto_custo").select("custo_unitario").eq("produto_id", produtoId).maybeSingle(),
    supabase.from("produto_fornecedor").select("fornecedor_id").eq("produto_id", produtoId),
    listarCategorias(supabase, ctx.estabelecimento.id),
    supabase.from("fornecedor").select("id, nome").eq("estabelecimento_id", ctx.estabelecimento.id).eq("ativo", true).order("nome"),
  ]);
  if (!produto) notFound();

  return (
    <>
      <CabecalhoPagina
        voltar={
          <Link href="/produtos" className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-mist-700 hover:text-deep-950">
            <ArrowLeft aria-hidden className="size-4" />
            Produtos
          </Link>
        }
        titulo={produto.nome}
        descricao="O saldo só muda por movimentação. Para corrigir a quantidade, registre uma contagem."
      />
      <FormProduto
        categorias={categorias}
        fornecedores={fornecedores ?? []}
        produto={{
          id: produto.id,
          nome: produto.nome,
          unidade: produto.unidade,
          estoqueMinimo: Number(produto.estoque_minimo),
          categoriaId: produto.categoria_id,
          custo: custo ? Number(custo.custo_unitario) : null,
          ativo: produto.ativo,
          fornecedores: (vinculos ?? []).map((v) => v.fornecedor_id),
        }}
      />
    </>
  );
}
