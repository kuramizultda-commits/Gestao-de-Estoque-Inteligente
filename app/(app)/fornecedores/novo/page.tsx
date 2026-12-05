import type { Metadata } from "next";
import { CabecalhoPagina, LinkVoltar } from "@/components/pagina";
import { listarProdutos } from "@/features/estoque/dados";
import { FormFornecedor } from "@/features/fornecedores/form-fornecedor";
import { exigirGestor } from "@/lib/contexto";

export const metadata: Metadata = { title: "Novo fornecedor" };

export default async function PaginaNovoFornecedor() {
  const ctx = await exigirGestor();
  const produtos = await listarProdutos(ctx.supabase, ctx);
  return (
    <>
      <CabecalhoPagina voltar={<LinkVoltar href="/fornecedores">Fornecedores</LinkVoltar>} titulo="Novo fornecedor" />
      <FormFornecedor produtos={produtos} />
    </>
  );
}
