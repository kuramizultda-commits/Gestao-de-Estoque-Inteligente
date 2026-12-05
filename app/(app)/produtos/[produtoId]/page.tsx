import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CabecalhoPagina, LinkVoltar } from "@/components/pagina";
import { listarCategorias, listarProdutos, opcoesDeLocal } from "@/features/estoque/dados";
import { fornecedoresParaProduto, unidadeTravada } from "@/features/produtos/dados";
import { FormProduto } from "@/features/produtos/form-produto";
import { exigirGestor } from "@/lib/contexto";

export const metadata: Metadata = { title: "Editar produto" };

export default async function PaginaEditarProduto({ params }: { params: Promise<{ produtoId: string }> }) {
  const { produtoId } = await params;
  const ctx = await exigirGestor();
  const { supabase } = ctx;
  const [{ data: produto }, { data: custo }, { data: vinculos }, categorias, todos, travada] = await Promise.all([
    supabase.from("produto").select("id, nome, unidade, local, estoque_minimo, categoria_id, ativo").eq("id", produtoId).maybeSingle(),
    supabase.from("produto_custo").select("custo_unitario").eq("produto_id", produtoId).maybeSingle(),
    supabase.from("produto_fornecedor").select("fornecedor_id").eq("produto_id", produtoId),
    listarCategorias(supabase, ctx.estabelecimento.id),
    listarProdutos(supabase, ctx, { incluirInativos: true }),
    unidadeTravada(supabase, produtoId),
  ]);
  if (!produto) notFound();
  const associados = (vinculos ?? []).map((v) => v.fornecedor_id);
  const fornecedores = await fornecedoresParaProduto(supabase, ctx.estabelecimento.id, associados);

  return (
    <>
      <CabecalhoPagina
        voltar={<LinkVoltar href="/produtos">Produtos</LinkVoltar>}
        titulo={produto.nome}
        descricao="O saldo só muda por movimentação. Para corrigir a quantidade, registre uma contagem."
      />
      <FormProduto
        categorias={categorias}
        locais={opcoesDeLocal(todos)}
        fornecedores={fornecedores}
        produto={{
          id: produto.id,
          nome: produto.nome,
          unidade: produto.unidade,
          estoqueMinimo: Number(produto.estoque_minimo),
          categoriaId: produto.categoria_id,
          local: produto.local,
          custo: custo ? Number(custo.custo_unitario) : null,
          ativo: produto.ativo,
          fornecedores: associados,
          unidadeTravada: travada,
        }}
      />
    </>
  );
}
