import "server-only";
import type { criarClienteServidor } from "@/lib/supabase/server";

type Cliente = Awaited<ReturnType<typeof criarClienteServidor>>;

export type Cotado = { fornecedor: string; preco: number; quando: string; escolhido: boolean };

export type ComparativoItem = {
  produtoId: string;
  nome: string;
  unidade: string;
  escolhido: number;
  /** Os outros fornecedores que cotaram este item na mesma cotação. */
  mesmaCotacao: Cotado[];
  /** As últimas cotações anteriores deste produto (mais recentes primeiro). */
  anteriores: Cotado[];
  ultimoPago: { fornecedor: string; preco: number; quando: string } | null;
};

type PedidoPendente = {
  id: string;
  cotacao_id: string | null;
  fornecedor_id: string;
  item_pedido: { preco_unitario: number; produto_id: string; produto: { nome: string; unidade: string } | null }[];
};

const MAX_ANTERIORES = 4;

/** Para cada pedido aguardando aprovação: preços da mesma cotação, cotações anteriores e último preço pago. */
export async function comparativoDosPedidos(supabase: Cliente, pedidos: PedidoPendente[]) {
  const resultado = new Map<string, ComparativoItem[]>();
  const produtos = [...new Set(pedidos.flatMap((p) => p.item_pedido.map((i) => i.produto_id)))];
  if (produtos.length === 0) return resultado;

  const [{ data: itensCotados }, { data: pagos }] = await Promise.all([
    supabase.from("item_cotacao").select("id, cotacao_id, produto_id").in("produto_id", produtos).limit(1000),
    supabase
      .from("preco_pago")
      .select("produto_id, preco_unitario, pago_em, fornecedor(nome)")
      .in("produto_id", produtos)
      .order("pago_em", { ascending: false })
      .limit(500),
  ]);

  const idsItens = (itensCotados ?? []).map((i) => i.id);
  const { data: precos } = idsItens.length
    ? await supabase
        .from("item_resposta")
        .select("resposta_id, item_cotacao_id, preco_unitario")
        .in("item_cotacao_id", idsItens)
        .not("preco_unitario", "is", null)
    : { data: [] };

  const idsRespostas = [...new Set((precos ?? []).map((p) => p.resposta_id))];
  const { data: respostas } = idsRespostas.length
    ? await supabase
        .from("resposta_fornecedor")
        .select("id, respondido_em, cotacao_fornecedor(fornecedor_id, fornecedor(nome))")
        .in("id", idsRespostas)
    : { data: [] };

  const itemPorId = new Map((itensCotados ?? []).map((i) => [i.id, i]));
  const respostaPorId = new Map((respostas ?? []).map((r) => [r.id, r]));

  // Todas as cotações de preço por produto.
  const cotacoesDoProduto = new Map<string, { cotacaoId: string; fornecedorId: string; fornecedor: string; preco: number; quando: string }[]>();
  for (const p of precos ?? []) {
    const item = itemPorId.get(p.item_cotacao_id);
    const resposta = respostaPorId.get(p.resposta_id);
    if (!item || !resposta?.cotacao_fornecedor || p.preco_unitario === null) continue;
    const lista = cotacoesDoProduto.get(item.produto_id) ?? [];
    lista.push({
      cotacaoId: item.cotacao_id,
      fornecedorId: resposta.cotacao_fornecedor.fornecedor_id,
      fornecedor: resposta.cotacao_fornecedor.fornecedor?.nome ?? "Fornecedor",
      preco: Number(p.preco_unitario),
      quando: resposta.respondido_em,
    });
    cotacoesDoProduto.set(item.produto_id, lista);
  }

  for (const pedido of pedidos) {
    resultado.set(
      pedido.id,
      pedido.item_pedido
        .map((i): ComparativoItem => {
          const todas = cotacoesDoProduto.get(i.produto_id) ?? [];
          const pago = (pagos ?? []).find((x) => x.produto_id === i.produto_id);
          return {
            produtoId: i.produto_id,
            nome: i.produto?.nome ?? "Item",
            unidade: i.produto?.unidade ?? "",
            escolhido: Number(i.preco_unitario),
            mesmaCotacao: todas
              .filter((c) => c.cotacaoId === pedido.cotacao_id)
              .map((c) => ({ ...c, escolhido: c.fornecedorId === pedido.fornecedor_id }))
              .sort((a, b) => a.preco - b.preco),
            anteriores: todas
              .filter((c) => c.cotacaoId !== pedido.cotacao_id)
              .sort((a, b) => b.quando.localeCompare(a.quando))
              .slice(0, MAX_ANTERIORES)
              .map((c) => ({ ...c, escolhido: false })),
            ultimoPago: pago
              ? { fornecedor: pago.fornecedor?.nome ?? "Fornecedor", preco: Number(pago.preco_unitario), quando: pago.pago_em }
              : null,
          };
        })
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    );
  }
  return resultado;
}
