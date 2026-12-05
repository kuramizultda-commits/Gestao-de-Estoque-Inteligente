import { ChevronRight, Handshake, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CabecalhoPagina, EstadoVazio, Painel } from "@/components/pagina";
import { BotaoLink } from "@/components/ui/button";
import { Selo } from "@/components/ui/selo";
import { statusCotacao } from "@/features/cotacoes/status";
import { exigirGestor } from "@/lib/contexto";
import { formatarData } from "@/lib/format";

export const metadata: Metadata = { title: "Cotações" };

export default async function PaginaCotacoes() {
  const ctx = await exigirGestor();
  const { data } = await ctx.supabase
    .from("cotacao")
    .select("id, status, criado_em, item_cotacao(produto(nome)), cotacao_fornecedor(respondido_em, fornecedor(nome))")
    .eq("estabelecimento_id", ctx.estabelecimento.id)
    .order("criado_em", { ascending: false })
    .limit(50);
  const cotacoes = data ?? [];

  return (
    <>
      <CabecalhoPagina
        titulo="Cotações"
        descricao="Peça preço a vários fornecedores de uma vez e compare lado a lado."
        acoes={
          <BotaoLink href="/cotacoes/nova">
            <Plus aria-hidden />
            Nova cotação
          </BotaoLink>
        }
      />
      <Painel>
        {cotacoes.length === 0 ? (
          <EstadoVazio
            icone={Handshake}
            titulo="Nenhuma cotação ainda"
            acao={<BotaoLink href="/cotacoes/nova?alerta=1">Cotar itens em alerta</BotaoLink>}
          >
            A cotação começa pelos itens abaixo do mínimo. Os fornecedores respondem por link, sem criar conta.
          </EstadoVazio>
        ) : (
          <ul className="divide-y divide-mist-200">
            {cotacoes.map((c) => {
              const st = statusCotacao[c.status];
              const respondidas = c.cotacao_fornecedor.filter((f) => f.respondido_em).length;
              const nomes = c.item_cotacao.map((i) => i.produto?.nome).filter(Boolean);
              return (
                <li key={c.id}>
                  <Link href={`/cotacoes/${c.id}`} className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-mist-50 sm:px-5">
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-deep-950">Cotação de {formatarData(c.criado_em)}</span>
                        <Selo tom={st.tom}>{st.rotulo}</Selo>
                        {c.status === "enviada" && respondidas > 0 && <Selo tom="alerta">Gerar pedido</Selo>}
                      </span>
                      <span className="mt-0.5 block truncate text-sm text-mist-600">
                        {nomes.slice(0, 4).join(", ")}
                        {nomes.length > 4 && ` e mais ${nomes.length - 4}`}
                      </span>
                    </span>
                    <span className="numeros hidden shrink-0 text-right text-sm text-mist-600 sm:block">
                      {respondidas} de {c.cotacao_fornecedor.length} responderam
                    </span>
                    <ChevronRight aria-hidden className="size-5 shrink-0 text-mist-400" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Painel>
    </>
  );
}
