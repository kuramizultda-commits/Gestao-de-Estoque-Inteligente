import "server-only";
import type { ItemSelecionavel } from "@/components/seletor-com-busca";
import type { criarClienteServidor } from "@/lib/supabase/server";

type Cliente = Awaited<ReturnType<typeof criarClienteServidor>>;

const canal = { link: "link", email: "e-mail", whatsapp: "WhatsApp" } as const;

/** Fornecedores ativos, mais os inativos já associados ao produto (para não perder o vínculo). */
export async function fornecedoresParaProduto(
  supabase: Cliente,
  estabelecimentoId: string,
  jaAssociados: string[] = [],
): Promise<ItemSelecionavel[]> {
  const associados = new Set(jaAssociados);
  const { data } = await supabase
    .from("fornecedor")
    .select("id, nome, ativo, canal_preferido")
    .eq("estabelecimento_id", estabelecimentoId)
    .order("nome");
  return (data ?? [])
    .filter((f) => f.ativo || associados.has(f.id))
    .map((f) => ({
      id: f.id,
      nome: f.nome,
      detalhe: `por ${canal[f.canal_preferido]}${f.ativo ? "" : " · inativo"}`,
    }));
}

/** A unidade trava depois do primeiro uso: movimentação, cotação, pedido ou preço pago. */
export async function unidadeTravada(supabase: Cliente, produtoId: string) {
  const usos = await Promise.all(
    (["movimentacao", "item_cotacao", "item_pedido", "preco_pago"] as const).map((tabela) =>
      supabase.from(tabela).select("produto_id", { count: "exact", head: true }).eq("produto_id", produtoId),
    ),
  );
  return usos.some((r) => (r.count ?? 0) > 0);
}
