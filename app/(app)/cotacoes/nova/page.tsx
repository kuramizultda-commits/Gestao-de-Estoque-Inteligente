import type { Metadata } from "next";
import { CabecalhoPagina, LinkVoltar } from "@/components/pagina";
import { listarProdutos, sugestaoReposicao } from "@/features/estoque/dados";
import { FormNovaCotacao } from "@/features/cotacoes/form-nova-cotacao";
import { exigirGestor } from "@/lib/contexto";

export const metadata: Metadata = { title: "Nova cotação" };

export default async function PaginaNovaCotacao({
  searchParams,
}: {
  searchParams: Promise<{ produtos?: string | string[]; alerta?: string }>;
}) {
  const params = await searchParams;
  const ctx = await exigirGestor();
  const [produtos, { data: fornecedores }, { data: vinculos }] = await Promise.all([
    listarProdutos(ctx.supabase, ctx),
    ctx.supabase
      .from("fornecedor")
      .select("id, nome, canal_preferido, whatsapp, email")
      .eq("estabelecimento_id", ctx.estabelecimento.id)
      .eq("ativo", true)
      .order("nome"),
    ctx.supabase.from("produto_fornecedor").select("produto_id, fornecedor_id").eq("estabelecimento_id", ctx.estabelecimento.id),
  ]);

  const pedidos = ([] as string[]).concat(params.produtos ?? []);
  const iniciais =
    pedidos.length > 0
      ? pedidos.filter((id) => produtos.some((p) => p.id === id))
      : params.alerta
        ? produtos.filter((p) => p.atual <= p.minimo).map((p) => p.id)
        : [];

  return (
    <>
      <CabecalhoPagina
        voltar={<LinkVoltar href="/cotacoes">Cotações</LinkVoltar>}
        titulo="Nova cotação"
        descricao="Confira as quantidades, escolha quem cotar e envie os links."
      />
      <FormNovaCotacao
        selecionadosIniciais={iniciais}
        produtos={produtos.map((p) => ({
          id: p.id,
          nome: p.nome,
          unidade: p.unidade,
          atual: p.atual,
          minimo: p.minimo,
          sugerida: sugestaoReposicao(p.atual, p.minimo),
          fornecedores: (vinculos ?? []).filter((v) => v.produto_id === p.id).map((v) => v.fornecedor_id),
        }))}
        fornecedores={(fornecedores ?? []).map((f) => ({
          id: f.id,
          nome: f.nome,
          canal: f.canal_preferido,
          contato: f.whatsapp ?? f.email,
        }))}
      />
    </>
  );
}
