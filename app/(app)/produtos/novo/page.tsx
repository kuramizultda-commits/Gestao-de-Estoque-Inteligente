import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CabecalhoPagina } from "@/components/pagina";
import { listarCategorias } from "@/features/estoque/dados";
import { FormProduto } from "@/features/produtos/form-produto";
import { exigirGestor } from "@/lib/contexto";

export const metadata: Metadata = { title: "Novo produto" };

export default async function PaginaNovoProduto() {
  const ctx = await exigirGestor();
  const [categorias, { data: fornecedores }] = await Promise.all([
    listarCategorias(ctx.supabase, ctx.estabelecimento.id),
    ctx.supabase.from("fornecedor").select("id, nome").eq("estabelecimento_id", ctx.estabelecimento.id).eq("ativo", true).order("nome"),
  ]);
  return (
    <>
      <CabecalhoPagina
        voltar={
          <Link href="/produtos" className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-mist-700 hover:text-deep-950">
            <ArrowLeft aria-hidden className="size-4" />
            Produtos
          </Link>
        }
        titulo="Novo produto"
      />
      <FormProduto categorias={categorias} fornecedores={fornecedores ?? []} />
    </>
  );
}
