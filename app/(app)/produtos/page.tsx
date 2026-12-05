import { Package, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CabecalhoPagina, EstadoVazio, Painel } from "@/components/pagina";
import { BotaoLink } from "@/components/ui/button";
import { Selo } from "@/components/ui/selo";
import { listarProdutos } from "@/features/estoque/dados";
import { exigirGestor } from "@/lib/contexto";
import { formatarMoeda, formatarQuantidade } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Produtos" };

export default async function PaginaProdutos({ searchParams }: { searchParams: Promise<{ criado?: string; salvo?: string }> }) {
  const { criado, salvo } = await searchParams;
  const ctx = await exigirGestor();
  const [produtos, { data: vinculos }] = await Promise.all([
    listarProdutos(ctx.supabase, ctx, { incluirInativos: true }),
    ctx.supabase.from("produto_fornecedor").select("produto_id").eq("estabelecimento_id", ctx.estabelecimento.id),
  ]);
  const qtdFornecedores = new Map<string, number>();
  for (const v of vinculos ?? []) qtdFornecedores.set(v.produto_id, (qtdFornecedores.get(v.produto_id) ?? 0) + 1);
  const destaque = criado ?? salvo;

  return (
    <>
      <CabecalhoPagina
        titulo="Produtos"
        descricao="Cadastro de insumos: unidade, estoque mínimo, custo e fornecedores."
        acoes={
          <BotaoLink href="/produtos/novo">
            <Plus aria-hidden />
            Novo produto
          </BotaoLink>
        }
      />
      {destaque && (
        <p role="status" className="mb-4 rounded-xl bg-verde-50 px-4 py-3 text-[0.95rem] text-verde-700">
          {criado ? "Produto cadastrado." : "Alterações salvas."}
        </p>
      )}
      <Painel>
        {produtos.length === 0 ? (
          <EstadoVazio icone={Package} titulo="Nenhum produto cadastrado" acao={<BotaoLink href="/produtos/novo">Cadastrar o primeiro</BotaoLink>}>
            Comece pelos itens que mais faltam. Com o estoque mínimo informado, os alertas passam a funcionar.
          </EstadoVazio>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <thead className="border-b border-mist-200 text-sm text-mist-600">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium sm:px-5">Produto</th>
                  <th scope="col" className="hidden px-3 py-3 text-right font-medium md:table-cell">Mínimo</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Estoque</th>
                  <th scope="col" className="hidden px-3 py-3 text-right font-medium sm:table-cell">Custo</th>
                  <th scope="col" className="hidden px-3 py-3 text-right font-medium lg:table-cell">Fornecedores</th>
                  <th scope="col" className="px-4 py-3 sm:px-5"><span className="sr-only">Editar</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mist-200">
                {produtos.map((p) => (
                  <tr key={p.id} className={cn("transition-colors hover:bg-mist-50", p.id === destaque && "bg-flow-50/60", !p.ativo && "text-mist-500")}>
                    <td className="px-4 py-3 sm:px-5">
                      <p className="font-semibold text-deep-950">
                        {p.nome} {!p.ativo && <Selo className="ml-1">Inativo</Selo>}
                      </p>
                      <p className="text-sm text-mist-600">{p.categoria ?? "Sem categoria"} · {p.unidade}</p>
                    </td>
                    <td className="numeros hidden px-3 py-3 text-right md:table-cell">{formatarQuantidade(p.minimo, p.unidade)}</td>
                    <td className={cn("numeros px-3 py-3 text-right", p.ativo && p.atual <= p.minimo && "font-semibold text-amber-700")}>
                      {formatarQuantidade(p.atual, p.unidade)}
                    </td>
                    <td className="numeros hidden px-3 py-3 text-right sm:table-cell">{p.custo !== null ? formatarMoeda(p.custo) : "—"}</td>
                    <td className="numeros hidden px-3 py-3 text-right lg:table-cell">{qtdFornecedores.get(p.id) ?? 0}</td>
                    <td className="px-4 py-1 text-right sm:px-5">
                      <Link href={`/produtos/${p.id}`} className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-flow-700 hover:underline">
                        Editar
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Painel>
    </>
  );
}
