import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CabecalhoPagina, LinkVoltar } from "@/components/pagina";
import { produtosParaFornecedor } from "@/features/fornecedores/dados";
import { FormFornecedor } from "@/features/fornecedores/form-fornecedor";
import { exigirGestor } from "@/lib/contexto";

export const metadata: Metadata = { title: "Editar fornecedor" };

export default async function PaginaEditarFornecedor({ params }: { params: Promise<{ fornecedorId: string }> }) {
  const { fornecedorId } = await params;
  const ctx = await exigirGestor();
  const { data: f } = await ctx.supabase
    .from("fornecedor")
    .select("id, nome, contato_nome, email, whatsapp, canal_preferido, prazo_entrega_dias, pedido_minimo, ativo, produto_fornecedor(produto_id)")
    .eq("id", fornecedorId)
    .maybeSingle();
  if (!f) notFound();

  const associados = f.produto_fornecedor.map((p) => p.produto_id);
  const produtos = await produtosParaFornecedor(ctx.supabase, ctx, associados);

  return (
    <>
      <CabecalhoPagina voltar={<LinkVoltar href="/fornecedores">Fornecedores</LinkVoltar>} titulo={f.nome} />
      <FormFornecedor
        produtos={produtos}
        fornecedor={{
          id: f.id,
          nome: f.nome,
          contato_nome: f.contato_nome,
          email: f.email,
          whatsapp: f.whatsapp,
          canal_preferido: f.canal_preferido,
          prazo_entrega_dias: f.prazo_entrega_dias,
          pedido_minimo: f.pedido_minimo !== null ? Number(f.pedido_minimo) : null,
          ativo: f.ativo,
          produtos: associados,
        }}
      />
    </>
  );
}
