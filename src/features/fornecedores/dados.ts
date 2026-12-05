import "server-only";
import type { ItemSelecionavel } from "@/components/seletor-com-busca";
import { listarProdutos } from "@/features/estoque/dados";
import type { Contexto } from "@/lib/contexto";
import type { criarClienteServidor } from "@/lib/supabase/server";

type Cliente = Awaited<ReturnType<typeof criarClienteServidor>>;

/**
 * Produtos para associar a um fornecedor: os ativos e os inativos que ele já fornece
 * (para que salvar o formulário não desfaça esses vínculos).
 */
export async function produtosParaFornecedor(
  supabase: Cliente,
  ctx: Pick<Contexto, "estabelecimento" | "perfil">,
  jaAssociados: string[] = [],
): Promise<ItemSelecionavel[]> {
  const associados = new Set(jaAssociados);
  const produtos = await listarProdutos(supabase, ctx, { incluirInativos: true });
  return produtos
    .filter((p) => p.ativo || associados.has(p.id))
    .map((p) => ({
      id: p.id,
      nome: p.nome,
      grupo: p.categoria,
      detalhe: [p.categoria ?? "Sem categoria", p.unidade, p.ativo ? null : "inativo"].filter(Boolean).join(" · "),
    }));
}
