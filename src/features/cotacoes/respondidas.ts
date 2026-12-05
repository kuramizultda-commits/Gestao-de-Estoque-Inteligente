import "server-only";
import type { criarClienteServidor } from "@/lib/supabase/server";

type Cliente = Awaited<ReturnType<typeof criarClienteServidor>>;

export type CotacaoRespondida = {
  id: string;
  criadoEm: string;
  respondidas: number;
  total: number;
  fornecedores: string[];
  ultimaResposta: string;
};

/** Cotações ainda abertas com pelo menos uma resposta: prontas para comparar e gerar pedido. */
export async function cotacoesRespondidas(supabase: Cliente, estabelecimentoId: string): Promise<CotacaoRespondida[]> {
  const { data } = await supabase
    .from("cotacao")
    .select("id, criado_em, cotacao_fornecedor(respondido_em, fornecedor(nome))")
    .eq("estabelecimento_id", estabelecimentoId)
    .eq("status", "enviada")
    .order("criado_em", { ascending: false })
    .limit(30);

  return (data ?? [])
    .map((c) => {
      const responderam = c.cotacao_fornecedor.filter((f) => f.respondido_em);
      return {
        id: c.id,
        criadoEm: c.criado_em,
        respondidas: responderam.length,
        total: c.cotacao_fornecedor.length,
        fornecedores: responderam.map((f) => f.fornecedor?.nome ?? "Fornecedor"),
        ultimaResposta: responderam.map((f) => f.respondido_em!).sort().at(-1) ?? c.criado_em,
      };
    })
    .filter((c) => c.respondidas > 0)
    .sort((a, b) => b.ultimaResposta.localeCompare(a.ultimaResposta));
}
