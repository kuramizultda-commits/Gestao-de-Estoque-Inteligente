import "server-only";
import type { criarClienteServidor } from "@/lib/supabase/server";
import type { ProdutoEstoque } from "@/features/estoque/dados";

type Cliente = Awaited<ReturnType<typeof criarClienteServidor>>;

/** RF06: itens no mínimo ou abaixo, do mais crítico (proporcionalmente) para o menos. */
export async function listarAlertas(supabase: Cliente, estabelecimentoId: string) {
  const [{ data: alertas }, { data: categorias }, { data: abertas }] = await Promise.all([
    supabase
      .from("produto_em_alerta")
      .select("id, nome, unidade, estoque_atual, estoque_minimo, categoria_id")
      .eq("estabelecimento_id", estabelecimentoId),
    supabase.from("categoria").select("id, nome").eq("estabelecimento_id", estabelecimentoId),
    supabase
      .from("solicitacao_reposicao")
      .select("produto_id")
      .eq("estabelecimento_id", estabelecimentoId)
      .eq("status", "aberta"),
  ]);
  const nomeCategoria = new Map((categorias ?? []).map((c) => [c.id, c.nome]));
  const solicitados = new Set((abertas ?? []).map((s) => s.produto_id));

  const lista: (ProdutoEstoque & { solicitado: boolean })[] = (alertas ?? []).map((a) => ({
    id: a.id,
    nome: a.nome,
    unidade: a.unidade,
    atual: Number(a.estoque_atual),
    minimo: Number(a.estoque_minimo),
    categoriaId: a.categoria_id,
    categoria: a.categoria_id ? (nomeCategoria.get(a.categoria_id) ?? null) : null,
    custo: null,
    solicitado: solicitados.has(a.id),
  }));

  const razao = (p: { atual: number; minimo: number }) => (p.minimo > 0 ? p.atual / p.minimo : 0);
  return lista.sort((a, b) => razao(a) - razao(b) || a.nome.localeCompare(b.nome, "pt-BR"));
}
