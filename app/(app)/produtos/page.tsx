import { FolderTree, Package, Plus, Search, SlidersHorizontal } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CabecalhoPagina, EstadoVazio, Painel } from "@/components/pagina";
import { BotaoLink, Button } from "@/components/ui/button";
import { Input } from "@/components/ui/campo";
import { SelectAuto } from "@/components/ui/select-auto";
import { Selo } from "@/components/ui/selo";
import { listarCategorias, listarProdutos } from "@/features/estoque/dados";
import { exigirGestor } from "@/lib/contexto";
import { formatarMoeda, formatarQuantidade } from "@/lib/format";
import { lerDecimal } from "@/lib/format/numero";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Produtos" };

type Filtros = {
  q?: string;
  categoria?: string;
  local?: string;
  situacao?: string;
  custo_min?: string;
  custo_max?: string;
  ordem?: string;
  criado?: string;
  salvo?: string;
};

const situacoes = [
  { valor: "", rotulo: "Todos" },
  { valor: "ativos", rotulo: "Ativos" },
  { valor: "alerta", rotulo: "Abaixo do mínimo" },
  { valor: "zerado", rotulo: "Sem estoque" },
  { valor: "inativos", rotulo: "Inativos" },
];

const ordens = [
  { valor: "", rotulo: "Nome (A–Z)" },
  { valor: "custo_desc", rotulo: "Maior custo" },
  { valor: "custo_asc", rotulo: "Menor custo" },
  { valor: "valor_desc", rotulo: "Maior valor em estoque" },
  { valor: "estoque_asc", rotulo: "Menor estoque (proporcional ao mínimo)" },
];

const normalizar = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR");

export default async function PaginaProdutos({ searchParams }: { searchParams: Promise<Filtros> }) {
  const filtros = await searchParams;
  const { q = "", categoria = "", local = "", situacao = "", custo_min = "", custo_max = "", ordem = "", criado, salvo } = filtros;
  const ctx = await exigirGestor();
  const [produtos, categorias, { data: vinculos }] = await Promise.all([
    listarProdutos(ctx.supabase, ctx, { incluirInativos: true }),
    listarCategorias(ctx.supabase, ctx.estabelecimento.id),
    ctx.supabase.from("produto_fornecedor").select("produto_id").eq("estabelecimento_id", ctx.estabelecimento.id),
  ]);
  const qtdFornecedores = new Map<string, number>();
  for (const v of vinculos ?? []) qtdFornecedores.set(v.produto_id, (qtdFornecedores.get(v.produto_id) ?? 0) + 1);
  const destaque = criado ?? salvo;

  const locais = [...new Set(produtos.map((p) => p.local).filter((l): l is string => Boolean(l)))].sort((a, b) =>
    a.localeCompare(b, "pt-BR"),
  );
  const temSemLocal = produtos.some((p) => !p.local);

  const termo = normalizar(q.trim());
  const minimo = custo_min ? lerDecimal(custo_min) : null;
  const maximo = custo_max ? lerDecimal(custo_max) : null;
  const faixaInvalida = minimo !== null && maximo !== null && minimo > maximo;

  const filtrados = produtos
    .filter(
      (p) =>
        (!termo || normalizar(p.nome).includes(termo)) &&
        (!categoria || (categoria === "__sem" ? !p.categoriaId : p.categoriaId === categoria)) &&
        (!local || (local === "__sem" ? !p.local : p.local === local)) &&
        (situacao !== "ativos" || p.ativo) &&
        (situacao !== "inativos" || !p.ativo) &&
        (situacao !== "alerta" || (p.ativo && p.atual <= p.minimo)) &&
        (situacao !== "zerado" || (p.ativo && p.atual <= 0)) &&
        (minimo === null || (p.custo !== null && p.custo >= minimo)) &&
        (maximo === null || (p.custo !== null && p.custo <= maximo)),
    )
    .sort((a, b) => {
      if (ordem === "custo_desc") return (b.custo ?? -1) - (a.custo ?? -1);
      if (ordem === "custo_asc") return (a.custo ?? Infinity) - (b.custo ?? Infinity);
      if (ordem === "valor_desc") return (b.custo ?? 0) * b.atual - (a.custo ?? 0) * a.atual;
      if (ordem === "estoque_asc") return a.atual / Math.max(a.minimo, 1) - b.atual / Math.max(b.minimo, 1);
      return a.nome.localeCompare(b.nome, "pt-BR");
    });

  const algumFiltro = Boolean(q || categoria || local || situacao || custo_min || custo_max);
  const contagem = (valor: string) =>
    produtos.filter((p) =>
      valor === "ativos" ? p.ativo : valor === "inativos" ? !p.ativo : valor === "alerta" ? p.ativo && p.atual <= p.minimo : valor === "zerado" ? p.ativo && p.atual <= 0 : true,
    ).length;

  const link = (extra: Partial<Filtros>) => {
    const base: Partial<Filtros> = { q, categoria, local, situacao, custo_min, custo_max, ordem, ...extra };
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(base)) if (v) params.set(k, v);
    const s = params.toString();
    return s ? `/produtos?${s}` : "/produtos";
  };

  return (
    <>
      <CabecalhoPagina
        titulo="Produtos"
        descricao="Cadastro de insumos: unidade, local, estoque mínimo, custo e fornecedores."
        acoes={
          <>
            <BotaoLink href="/produtos/categorias" variante="secundario">
              <FolderTree aria-hidden />
              Categorias
            </BotaoLink>
            <BotaoLink href="/produtos/novo">
              <Plus aria-hidden />
              Novo produto
            </BotaoLink>
          </>
        }
      />
      {destaque && (
        <p role="status" className="mb-4 rounded-xl bg-verde-50 px-4 py-3 text-[0.95rem] text-verde-700">
          {criado ? "Produto cadastrado." : "Alterações salvas."}
        </p>
      )}

      {produtos.length > 0 && (
        <form role="search" aria-label="Filtrar produtos" className="mb-4 space-y-3">
          {situacao && <input type="hidden" name="situacao" value={situacao} />}
          <div className="flex gap-2">
            <label className="relative block flex-1">
              <span className="sr-only">Buscar pelo nome</span>
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-mist-500" />
              <Input name="q" defaultValue={q} placeholder="Buscar pelo nome" className="pl-10" type="search" autoComplete="off" />
            </label>
            <Button type="submit" variante="escuro">
              <SlidersHorizontal aria-hidden />
              Filtrar
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
            <label className="col-span-2 md:col-span-1">
              <span className="mb-1 block text-sm font-semibold text-deep-900">Categoria</span>
              <SelectAuto name="categoria" defaultValue={categoria}>
                <option value="">Todas</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
                <option value="__sem">Sem categoria</option>
              </SelectAuto>
            </label>
            <label className="col-span-2 md:col-span-1">
              <span className="mb-1 block text-sm font-semibold text-deep-900">Local</span>
              <SelectAuto name="local" defaultValue={local}>
                <option value="">Todos</option>
                {locais.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
                {temSemLocal && <option value="__sem">Sem local definido</option>}
              </SelectAuto>
            </label>
            <label>
              <span className="mb-1 block text-sm font-semibold text-deep-900">Custo de (R$)</span>
              <Input name="custo_min" defaultValue={custo_min} inputMode="decimal" placeholder="0,00" aria-invalid={faixaInvalida} />
            </label>
            <label>
              <span className="mb-1 block text-sm font-semibold text-deep-900">até (R$)</span>
              <Input name="custo_max" defaultValue={custo_max} inputMode="decimal" placeholder="sem limite" aria-invalid={faixaInvalida} />
            </label>
            <label className="col-span-2 md:col-span-1">
              <span className="mb-1 block text-sm font-semibold text-deep-900">Ordenar por</span>
              <SelectAuto name="ordem" defaultValue={ordem}>
                {ordens.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.rotulo}
                  </option>
                ))}
              </SelectAuto>
            </label>
          </div>
          {faixaInvalida && <p className="text-sm text-pink-700">O custo inicial está maior que o final.</p>}
        </form>
      )}

      {produtos.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Situação">
          {situacoes.map((s) => (
            <Link
              key={s.valor}
              href={link({ situacao: s.valor })}
              aria-current={situacao === s.valor ? "true" : undefined}
              className={cn(
                "numeros inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold transition-colors",
                situacao === s.valor ? "border-deep-950 bg-deep-950 text-white" : "border-mist-300 bg-white text-deep-900 hover:border-mist-400",
              )}
            >
              {s.rotulo} ({contagem(s.valor)})
            </Link>
          ))}
        </div>
      )}

      <Painel>
        {produtos.length === 0 ? (
          <EstadoVazio icone={Package} titulo="Nenhum produto cadastrado" acao={<BotaoLink href="/produtos/novo">Cadastrar o primeiro</BotaoLink>}>
            Comece pelos itens que mais faltam. Com o estoque mínimo informado, os alertas passam a funcionar.
          </EstadoVazio>
        ) : filtrados.length === 0 ? (
          <EstadoVazio icone={Search} titulo="Nada encontrado" acao={<BotaoLink href="/produtos" variante="secundario">Limpar filtros</BotaoLink>}>
            Nenhum produto corresponde à busca e aos filtros escolhidos.
          </EstadoVazio>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 border-b border-mist-200 px-4 py-2.5 text-sm text-mist-600 sm:px-5">
              <span className="numeros" aria-live="polite">
                {filtrados.length === produtos.length ? `${produtos.length} produtos` : `${filtrados.length} de ${produtos.length} produtos`}
              </span>
              {algumFiltro && (
                <Link href={ordem ? `/produtos?ordem=${ordem}` : "/produtos"} className="inline-flex min-h-11 items-center font-semibold text-flow-700 hover:underline">
                  Limpar filtros
                </Link>
              )}
            </div>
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
                  {filtrados.map((p) => (
                    <tr key={p.id} className={cn("transition-colors hover:bg-mist-50", p.id === destaque && "bg-flow-50/60", !p.ativo && "text-mist-500")}>
                      <td className="px-4 py-3 sm:px-5">
                        <p className="font-semibold text-deep-950">
                          {p.nome} {!p.ativo && <Selo className="ml-1">Inativo</Selo>}
                        </p>
                        <p className="text-sm text-mist-600">
                          {[p.categoria ?? "Sem categoria", p.unidade, p.local].filter(Boolean).join(" · ")}
                        </p>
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
          </>
        )}
      </Painel>
    </>
  );
}
