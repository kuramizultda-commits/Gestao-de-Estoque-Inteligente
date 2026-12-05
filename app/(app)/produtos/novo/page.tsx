import type { Metadata } from "next";
import { CabecalhoPagina, LinkVoltar } from "@/components/pagina";
import { listarCategorias, listarProdutos, opcoesDeLocal } from "@/features/estoque/dados";
import { fornecedoresParaProduto } from "@/features/produtos/dados";
import { FormProduto } from "@/features/produtos/form-produto";
import { exigirGestor } from "@/lib/contexto";

export const metadata: Metadata = { title: "Novo produto" };

export default async function PaginaNovoProduto() {
  const ctx = await exigirGestor();
  const [categorias, todos, fornecedores] = await Promise.all([
    listarCategorias(ctx.supabase, ctx.estabelecimento.id),
    listarProdutos(ctx.supabase, ctx, { incluirInativos: true }),
    fornecedoresParaProduto(ctx.supabase, ctx.estabelecimento.id),
  ]);
  return (
    <>
      <CabecalhoPagina voltar={<LinkVoltar href="/produtos">Produtos</LinkVoltar>} titulo="Novo produto" />
      <FormProduto categorias={categorias} locais={opcoesDeLocal(todos)} fornecedores={fornecedores} />
    </>
  );
}
