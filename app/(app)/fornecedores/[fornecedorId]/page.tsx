import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CabecalhoPagina, LinkVoltar } from "@/components/pagina";
import { listarProdutos } from "@/features/estoque/dados";
import { FormFornecedor } from "@/features/fornecedores/form-fornecedor";
import { exigirGestor } from "@/lib/contexto";

export const metadata: Metadata = { title: "Editar fornecedor" };

export default async function PaginaEditarFornecedor({ params }: { params: Promise<{ fornecedorId: string }> }) {
  const { fornecedorId } = await params;
  const ctx = await exigirGestor();
  const [{ data: f }, produtos] = await Promise.all([
    ctx.supabase
      .from("fornecedor")
      .select("id, nome, contato_nome, email, whatsapp, canal_preferido, prazo_entrega_dias, pedido_minimo, ativo, produto_fornecedor(produto_id)")
      .eq("id", fornecedorId)
      .maybeSingle(),
    listarProdutos(ctx.supabase, ctx),
  ]);
  if (!f) notFound();

  return (
    <>
      <CabecalhoPagina voltar={<LinkVoltar href="/fornecedores">Fornecedores</LinkVoltar>} titulo={f.nome} />
      <FormFornecedor
        produtos={produtos}
        fornecedor={{
          ...f,
          prazo_entrega_dias: f.prazo_entrega_dias,
          pedido_minimo: f.pedido_minimo !== null ? Number(f.pedido_minimo) : null,
          produtos: f.produto_fornecedor.map((p) => p.produto_id),
        }}
      />
    </>
  );
}
