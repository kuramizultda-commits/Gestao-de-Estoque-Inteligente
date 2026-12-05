import { TrendingDown, TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CabecalhoPagina, Dado, Painel } from "@/components/pagina";
import { listarProdutos } from "@/features/estoque/dados";
import { comprasNoPeriodo, diasAtras, economiaComCotacoes, inicioDoMes } from "@/features/painel/dados";
import { RankingValores } from "@/features/painel/ranking";
import { exigirGestor } from "@/lib/contexto";
import { formatarData, formatarMoeda } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Financeiro" };

const periodos = [
  { id: "mes", rotulo: "Este mês" },
  { id: "30", rotulo: "30 dias" },
  { id: "90", rotulo: "90 dias" },
] as const;

function agrupar<T>(lista: T[], chave: (x: T) => string, valor: (x: T) => number) {
  const m = new Map<string, number>();
  for (const x of lista) m.set(chave(x), (m.get(chave(x)) ?? 0) + valor(x));
  return [...m].map(([rotulo, v]) => ({ rotulo, valor: v })).sort((a, b) => b.valor - a.valor);
}

export default async function PaginaFinanceiro({ searchParams }: { searchParams: Promise<{ periodo?: string }> }) {
  const { periodo: p } = await searchParams;
  const periodo = periodos.find((x) => x.id === p)?.id ?? "mes";
  const desde = periodo === "mes" ? inicioDoMes() : diasAtras(Number(periodo));

  const ctx = await exigirGestor();
  const { supabase } = ctx;
  const est = ctx.estabelecimento.id;
  const [produtos, compras, historico90] = await Promise.all([
    listarProdutos(supabase, ctx),
    comprasNoPeriodo(supabase, est, desde),
    comprasNoPeriodo(supabase, est, diasAtras(90)),
  ]);
  const { economia, comprasCotadas } = await economiaComCotacoes(supabase, compras.compras);

  const porProduto = new Map(produtos.map((x) => [x.id, x]));
  const valorEstoque = produtos.reduce((s, x) => s + (x.custo ?? 0) * x.atual, 0);
  const gastoCategoria = agrupar(compras.compras, (c) => porProduto.get(c.produtoId)?.categoria ?? "Sem categoria", (c) => c.quantidade * c.preco);
  const gastoFornecedor = agrupar(compras.compras, (c) => c.fornecedor, (c) => c.quantidade * c.preco);
  const estoqueCategoria = agrupar(produtos, (x) => x.categoria ?? "Sem categoria", (x) => (x.custo ?? 0) * x.atual);

  // Variação: último preço pago contra o anterior, nos últimos 90 dias.
  const variacoes = [...new Set(historico90.compras.map((c) => c.produtoId))]
    .map((id) => {
      const lista = historico90.compras.filter((c) => c.produtoId === id);
      if (lista.length < 2 || lista[0].preco === lista[1].preco) return null;
      return {
        id,
        nome: porProduto.get(id)?.nome ?? "Produto",
        atual: lista[0].preco,
        anterior: lista[1].preco,
        em: lista[0].pagoEm,
        pct: ((lista[0].preco - lista[1].preco) / lista[1].preco) * 100,
      };
    })
    .filter((v) => v !== null)
    .sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct))
    .slice(0, 8);

  return (
    <>
      <CabecalhoPagina
        titulo="Financeiro"
        descricao={`Valores a partir de ${formatarData(desde)}. Compras contam no recebimento.`}
        acoes={
          <nav aria-label="Período" className="flex gap-1 rounded-2xl bg-mist-100 p-1">
            {periodos.map((x) => (
              <Link
                key={x.id}
                href={`/financeiro?periodo=${x.id}`}
                aria-current={periodo === x.id ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-xl px-3.5 text-sm font-semibold transition-colors",
                  periodo === x.id ? "bg-white text-deep-950 shadow-macia" : "text-mist-600 hover:text-deep-900",
                )}
              >
                {x.rotulo}
              </Link>
            ))}
          </nav>
        }
      />

      <dl className="mb-6 grid grid-cols-2 gap-x-6 gap-y-5 rounded-2xl border border-mist-200 bg-white px-5 py-4 shadow-macia lg:grid-cols-4 lg:divide-x lg:divide-mist-200 lg:px-0 [&>div]:lg:px-6">
        <Dado rotulo="Valor em estoque" valor={formatarMoeda(valorEstoque)} detalhe="saldo × custo atual" />
        <Dado rotulo="Compras no período" valor={formatarMoeda(compras.total)} detalhe={`inclui frete de ${formatarMoeda(compras.frete)}`} />
        <Dado
          rotulo="Economia com cotações"
          valor={<span className={economia > 0 ? "text-verde-700" : undefined}>{formatarMoeda(economia)}</span>}
          detalhe="contra o maior preço recebido"
        />
        <Dado rotulo="Compras via cotação" valor={comprasCotadas} detalhe={`de ${compras.compras.length} itens comprados`} />
      </dl>

      <div className="grid gap-5 lg:grid-cols-2">
        <Painel titulo="Compras por categoria">
          <RankingValores legenda="Compras por categoria no período" linhas={gastoCategoria} vazio="Nenhuma compra recebida no período." />
        </Painel>
        <Painel titulo="Compras por fornecedor">
          <RankingValores legenda="Compras por fornecedor no período" linhas={gastoFornecedor} vazio="Nenhuma compra recebida no período." />
        </Painel>
        <Painel titulo="Valor em estoque por categoria">
          <RankingValores legenda="Valor em estoque por categoria" linhas={estoqueCategoria} vazio="Informe o custo dos produtos para ver o valor em estoque." />
        </Painel>
        <Painel titulo="Variação de preço (90 dias)">
          {variacoes.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-mist-600">Sem variação de preço nas compras dos últimos 90 dias.</p>
          ) : (
            <ul className="divide-y divide-mist-200">
              {variacoes.map((v) => {
                const subiu = v.pct > 0;
                const Icone = subiu ? TrendingUp : TrendingDown;
                return (
                  <li key={v.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                    <Icone aria-hidden className={cn("size-5 shrink-0", subiu ? "text-amber-600" : "text-verde-700")} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.95rem] font-semibold text-deep-950">{v.nome}</p>
                      <p className="numeros text-sm text-mist-600">
                        {formatarMoeda(v.anterior)} → {formatarMoeda(v.atual)} · {formatarData(v.em)}
                      </p>
                    </div>
                    <p className={cn("numeros shrink-0 font-semibold", subiu ? "text-amber-700" : "text-verde-700")}>
                      {subiu ? "subiu" : "caiu"} {Math.abs(v.pct).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Painel>
      </div>
    </>
  );
}
