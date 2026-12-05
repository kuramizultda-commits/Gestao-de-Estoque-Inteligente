import "server-only";
import type { criarClienteServidor } from "@/lib/supabase/server";

type Cliente = Awaited<ReturnType<typeof criarClienteServidor>>;

/** Início do mês corrente no fuso de São Paulo (sem horário de verão desde 2019). */
export function inicioDoMes(referencia = new Date()) {
  const partes = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" })
    .formatToParts(referencia)
    .reduce<Record<string, string>>((acc, p) => ({ ...acc, [p.type]: p.value }), {});
  return new Date(`${partes.year}-${partes.month}-01T00:00:00-03:00`);
}

export function diasAtras(dias: number) {
  return new Date(Date.now() - dias * 86_400_000);
}

export type Compra = {
  produtoId: string;
  fornecedorId: string;
  fornecedor: string;
  quantidade: number;
  preco: number;
  pagoEm: string;
  pedidoId: string | null;
};

/** RF17/RF18: compras (preço pago) e frete no período. */
export async function comprasNoPeriodo(supabase: Cliente, estabelecimentoId: string, desde: Date) {
  const [{ data: precos }, { data: pedidos }] = await Promise.all([
    supabase
      .from("preco_pago")
      .select("produto_id, fornecedor_id, quantidade, preco_unitario, pago_em, pedido_id, fornecedor(nome)")
      .eq("estabelecimento_id", estabelecimentoId)
      .gte("pago_em", desde.toISOString())
      .order("pago_em", { ascending: false }),
    supabase
      .from("pedido")
      .select("id, frete, recebido_em")
      .eq("estabelecimento_id", estabelecimentoId)
      .eq("status", "recebido")
      .gte("recebido_em", desde.toISOString()),
  ]);

  const compras: Compra[] = (precos ?? []).map((p) => ({
    produtoId: p.produto_id,
    fornecedorId: p.fornecedor_id,
    fornecedor: p.fornecedor?.nome ?? "Fornecedor",
    quantidade: Number(p.quantidade),
    preco: Number(p.preco_unitario),
    pagoEm: p.pago_em,
    pedidoId: p.pedido_id,
  }));
  const frete = (pedidos ?? []).reduce((s, p) => s + Number(p.frete), 0);
  const itens = compras.reduce((s, c) => s + c.quantidade * c.preco, 0);
  return { compras, frete, total: itens + frete };
}

/**
 * RF19: economia gerada pela cotação. Para cada compra que veio de uma cotação,
 * compara o preço pago com o maior preço recebido para o mesmo item naquela cotação.
 */
export async function economiaComCotacoes(supabase: Cliente, compras: Compra[]) {
  const pedidoIds = [...new Set(compras.map((c) => c.pedidoId).filter((id): id is string => Boolean(id)))];
  if (pedidoIds.length === 0) return { economia: 0, comprasCotadas: 0 };

  const { data: pedidos } = await supabase.from("pedido").select("id, cotacao_id").in("id", pedidoIds);
  const cotacaoPorPedido = new Map((pedidos ?? []).filter((p) => p.cotacao_id).map((p) => [p.id, p.cotacao_id as string]));
  const cotacaoIds = [...new Set(cotacaoPorPedido.values())];
  if (cotacaoIds.length === 0) return { economia: 0, comprasCotadas: 0 };

  const { data: respostas } = await supabase
    .from("item_resposta")
    .select("preco_unitario, cotacao_id, item_cotacao(produto_id)")
    .in("cotacao_id", cotacaoIds)
    .not("preco_unitario", "is", null);

  const maior = new Map<string, number>();
  for (const r of respostas ?? []) {
    const chave = `${r.cotacao_id}:${r.item_cotacao?.produto_id}`;
    maior.set(chave, Math.max(maior.get(chave) ?? 0, Number(r.preco_unitario)));
  }

  let economia = 0;
  let comprasCotadas = 0;
  for (const c of compras) {
    const cotacao = c.pedidoId ? cotacaoPorPedido.get(c.pedidoId) : undefined;
    const teto = cotacao ? maior.get(`${cotacao}:${c.produtoId}`) : undefined;
    if (teto === undefined) continue;
    comprasCotadas += 1;
    economia += Math.max(0, teto - c.preco) * c.quantidade;
  }
  return { economia, comprasCotadas };
}

export function totalPedido(itens: { quantidade: number; preco_unitario: number }[], frete: number) {
  return itens.reduce((s, i) => s + Number(i.quantidade) * Number(i.preco_unitario), 0) + Number(frete);
}
