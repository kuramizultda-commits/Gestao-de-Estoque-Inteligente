import "server-only";
import type { Contexto } from "@/lib/contexto";
import type { criarClienteServidor } from "@/lib/supabase/server";

type Cliente = Awaited<ReturnType<typeof criarClienteServidor>>;

export type ProdutoEstoque = {
  id: string;
  nome: string;
  unidade: string;
  atual: number;
  minimo: number;
  categoriaId: string | null;
  categoria: string | null;
  /** Onde o item fica guardado (ex.: Estoque, Prateleira). */
  local?: string | null;
  /** Só para o gestor (a RLS não devolve custo para a equipe). */
  custo: number | null;
};

/** Sugestões de local de armazenamento; o gestor pode digitar outros. */
export const LOCAIS_SUGERIDOS = ["Estoque", "Prateleira", "Câmara fria", "Freezer", "Depósito"];

/** Locais em uso mais as sugestões, sem repetir, em ordem alfabética. */
export function opcoesDeLocal(produtos: { local?: string | null }[]) {
  const usados = produtos.map((p) => p.local).filter((l): l is string => Boolean(l));
  const vistos = new Map<string, string>();
  for (const l of [...usados, ...LOCAIS_SUGERIDOS]) {
    const chave = l.toLocaleLowerCase("pt-BR");
    if (!vistos.has(chave)) vistos.set(chave, l);
  }
  return [...vistos.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export async function listarProdutos(
  supabase: Cliente,
  ctx: Pick<Contexto, "estabelecimento" | "perfil">,
  opcoes: { incluirInativos?: boolean } = {},
): Promise<(ProdutoEstoque & { ativo: boolean; local: string | null })[]> {
  let consulta = supabase
    .from("produto")
    .select("id, nome, unidade, estoque_atual, estoque_minimo, ativo, local, categoria_id, categoria(nome)")
    .eq("estabelecimento_id", ctx.estabelecimento.id)
    .order("nome");
  if (!opcoes.incluirInativos) consulta = consulta.eq("ativo", true);

  const [{ data: produtos }, custos] = await Promise.all([
    consulta,
    ctx.perfil === "gestor"
      ? supabase.from("produto_custo").select("produto_id, custo_unitario").eq("estabelecimento_id", ctx.estabelecimento.id)
      : Promise.resolve({ data: [] as { produto_id: string; custo_unitario: number }[] }),
  ]);
  const custoPor = new Map((custos.data ?? []).map((c) => [c.produto_id, Number(c.custo_unitario)]));

  return (produtos ?? []).map((p) => ({
    id: p.id,
    nome: p.nome,
    unidade: p.unidade,
    atual: Number(p.estoque_atual),
    minimo: Number(p.estoque_minimo),
    ativo: p.ativo,
    local: p.local,
    categoriaId: p.categoria_id,
    categoria: p.categoria?.nome ?? null,
    custo: custoPor.get(p.id) ?? null,
  }));
}

export async function listarCategorias(supabase: Cliente, estabelecimentoId: string) {
  const { data } = await supabase
    .from("categoria")
    .select("id, nome")
    .eq("estabelecimento_id", estabelecimentoId)
    .order("nome");
  return data ?? [];
}

/** Nome de quem fez cada ação. A equipe só enxerga o próprio cadastro (RLS). */
export async function mapaUsuarios(supabase: Cliente, estabelecimentoId: string) {
  const { data } = await supabase.from("usuario").select("id, nome").eq("estabelecimento_id", estabelecimentoId);
  return new Map((data ?? []).map((u) => [u.id, u.nome]));
}

/** Quantidade sugerida para repor: levar o saldo ao dobro do mínimo. */
export function sugestaoReposicao(atual: number, minimo: number) {
  const alvo = Math.max(minimo * 2, minimo + 1);
  return Math.max(1, Math.ceil(alvo - atual));
}
