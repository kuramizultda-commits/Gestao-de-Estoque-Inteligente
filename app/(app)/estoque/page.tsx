import { ArrowLeftRight, PackageSearch, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CabecalhoPagina, EstadoVazio, Painel } from "@/components/pagina";
import { BotaoLink } from "@/components/ui/button";
import { Input } from "@/components/ui/campo";
import { SelectAuto } from "@/components/ui/select-auto";
import { listarCategorias, listarProdutos } from "@/features/estoque/dados";
import { LinhaProduto } from "@/features/estoque/linha-produto";
import { exigirContexto } from "@/lib/contexto";
import { formatarMoeda } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Estoque" };

export default async function PaginaEstoque({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; categoria?: string; local?: string; filtro?: string }>;
}) {
  const { q = "", categoria = "", local = "", filtro = "" } = await searchParams;
  const ctx = await exigirContexto();
  const gestor = ctx.perfil === "gestor";
  const [produtos, categorias] = await Promise.all([
    listarProdutos(ctx.supabase, ctx),
    listarCategorias(ctx.supabase, ctx.estabelecimento.id),
  ]);

  const termo = q.trim().toLocaleLowerCase("pt-BR");
  const locais = [...new Set(produtos.map((p) => p.local).filter((l): l is string => Boolean(l)))].sort((a, b) =>
    a.localeCompare(b, "pt-BR"),
  );
  const filtrados = produtos.filter(
    (p) =>
      (!termo || p.nome.toLocaleLowerCase("pt-BR").includes(termo)) &&
      (!categoria || p.categoriaId === categoria) &&
      (!local || p.local === local) &&
      (filtro !== "alerta" || p.atual <= p.minimo),
  );
  const emAlerta = produtos.filter((p) => p.atual <= p.minimo).length;
  const valorTotal = produtos.reduce((s, p) => s + (p.custo ?? 0) * p.atual, 0);

  const link = (extra: Record<string, string>) => {
    const params = new URLSearchParams({ ...(q && { q }), ...(categoria && { categoria }), ...(local && { local }), ...extra });
    for (const [k, v] of [...params]) if (!v) params.delete(k);
    const s = params.toString();
    return s ? `/estoque?${s}` : "/estoque";
  };

  return (
    <>
      <CabecalhoPagina
        titulo="Estoque"
        descricao={
          gestor
            ? `${produtos.length} produtos ativos · valor em estoque ${formatarMoeda(valorTotal)}`
            : `${produtos.length} produtos ativos`
        }
        acoes={
          <BotaoLink href="/estoque/movimentar">
            <ArrowLeftRight aria-hidden />
            Movimentar
          </BotaoLink>
        }
      />

      <form className={cn("mb-4 grid gap-2", locais.length ? "sm:grid-cols-[minmax(0,1fr)_14rem_12rem]" : "sm:grid-cols-[minmax(0,1fr)_14rem]")} role="search">
        <label className="relative block">
          <span className="sr-only">Buscar produto</span>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-mist-500" />
          <Input name="q" defaultValue={q} placeholder="Buscar produto" className="pl-10" type="search" />
        </label>
        <div className="flex gap-2">
          <label className="flex-1">
            <span className="sr-only">Categoria</span>
            <SelectAuto name="categoria" defaultValue={categoria}>
              <option value="">Todas as categorias</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </SelectAuto>
          </label>
          {filtro && <input type="hidden" name="filtro" value={filtro} />}
          <button type="submit" className="sr-only">
            Filtrar
          </button>
        </div>
        {locais.length > 0 && (
          <label>
            <span className="sr-only">Local</span>
            <SelectAuto name="local" defaultValue={local}>
              <option value="">Todos os locais</option>
              {locais.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </SelectAuto>
          </label>
        )}
      </form>

      <div className="mb-4 flex gap-2" role="group" aria-label="Situação">
        {[
          { valor: "", rotulo: `Todos (${produtos.length})` },
          { valor: "alerta", rotulo: `Abaixo do mínimo (${emAlerta})` },
        ].map((f) => (
          <Link
            key={f.valor}
            href={link({ filtro: f.valor })}
            aria-current={filtro === f.valor ? "true" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold transition-colors",
              filtro === f.valor
                ? "border-deep-950 bg-deep-950 text-white"
                : "border-mist-300 bg-white text-deep-900 hover:border-mist-400",
            )}
          >
            {f.rotulo}
          </Link>
        ))}
      </div>

      <Painel>
        {filtrados.length === 0 ? (
          produtos.length === 0 ? (
            <EstadoVazio
              icone={PackageSearch}
              titulo="Nenhum produto cadastrado"
              acao={gestor && <BotaoLink href="/produtos/novo">Cadastrar produto</BotaoLink>}
            >
              {gestor
                ? "Cadastre os insumos com unidade e estoque mínimo para o sistema começar a avisar."
                : "O gestor ainda não cadastrou produtos."}
            </EstadoVazio>
          ) : (
            <EstadoVazio icone={Search} titulo="Nada encontrado" acao={<BotaoLink href="/estoque" variante="secundario">Limpar filtros</BotaoLink>}>
              Nenhum produto corresponde à busca ou ao filtro.
            </EstadoVazio>
          )
        ) : (
          <ul className="divide-y divide-mist-200">
            {filtrados.map((p) => (
              <li key={p.id}>
                <LinhaProduto produto={p} mostrarValor={gestor} href={`/estoque/${p.id}`} />
              </li>
            ))}
          </ul>
        )}
      </Painel>
    </>
  );
}
