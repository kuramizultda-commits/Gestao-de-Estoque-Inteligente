import { FileClock, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CabecalhoPagina, EstadoVazio, Painel } from "@/components/pagina";
import { SelectAuto } from "@/components/ui/select-auto";
import { Selo } from "@/components/ui/selo";
import { listarProdutos, mapaUsuarios } from "@/features/estoque/dados";
import { exigirGestor } from "@/lib/contexto";
import { formatarDataHora, formatarMoeda, formatarQuantidade } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Histórico" };

const abas = [
  { id: "movimentacoes", rotulo: "Movimentações" },
  { id: "precos", rotulo: "Preços pagos" },
  { id: "alteracoes", rotulo: "Alterações" },
] as const;

const nomeTabela: Record<string, string> = {
  produto: "Produto",
  produto_custo: "Custo",
  categoria: "Categoria",
  fornecedor: "Fornecedor",
  produto_fornecedor: "Vínculo produto–fornecedor",
  usuario: "Usuário",
  estabelecimento: "Estabelecimento",
  cotacao: "Cotação",
  cotacao_fornecedor: "Link de cotação",
  item_cotacao: "Item de cotação",
  pedido: "Pedido",
  item_pedido: "Item de pedido",
  aprovacao: "Aprovação",
  solicitacao_reposicao: "Solicitação",
  convite_usuario: "Convite",
};
const nomeOperacao: Record<string, string> = { INSERT: "Criou", UPDATE: "Alterou", DELETE: "Excluiu" };
const tipoMov = { entrada: "Entrada", saida: "Saída", ajuste: "Ajuste" } as const;

type Json = Record<string, unknown> | null;

function resumoAlteracao(antes: Json, depois: Json) {
  const nome = (depois?.nome ?? antes?.nome) as string | undefined;
  if (!antes || !depois) return nome ?? "";
  const ignorar = new Set(["atualizado_em", "criado_em"]);
  const campos = Object.keys(depois).filter((k) => !ignorar.has(k) && JSON.stringify(antes[k]) !== JSON.stringify(depois[k]));
  const detalhe = campos
    .slice(0, 3)
    .map((k) => `${k.replace(/_/g, " ")}: ${String(antes[k] ?? "—")} → ${String(depois[k] ?? "—")}`)
    .join("; ");
  return [nome, detalhe].filter(Boolean).join(" · ");
}

export default async function PaginaHistorico({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string; produto?: string }>;
}) {
  const { aba: abaParam, produto = "" } = await searchParams;
  const aba = abas.some((a) => a.id === abaParam) ? (abaParam as (typeof abas)[number]["id"]) : "movimentacoes";
  const ctx = await exigirGestor();
  const { supabase } = ctx;
  const est = ctx.estabelecimento.id;
  const [produtos, usuarios] = await Promise.all([listarProdutos(supabase, ctx, { incluirInativos: true }), mapaUsuarios(supabase, est)]);
  const autor = (id: string | null, suporte: boolean) => (suporte ? "Suporte KuraMizu" : id ? (usuarios.get(id) ?? "Usuário") : "Sistema");

  let conteudo: React.ReactNode;

  if (aba === "movimentacoes") {
    let q = supabase
      .from("movimentacao")
      .select("id, tipo, quantidade, saldo_anterior, saldo_posterior, motivo, criado_em, responsavel_id, via_suporte, produto(nome, unidade)")
      .eq("estabelecimento_id", est)
      .order("criado_em", { ascending: false })
      .limit(150);
    if (produto) q = q.eq("produto_id", produto);
    const { data } = await q;
    conteudo = !data?.length ? (
      <EstadoVazio icone={FileClock} titulo="Nenhuma movimentação">Entradas, saídas e contagens aparecem aqui, com quem fez e por quê.</EstadoVazio>
    ) : (
      <ul className="divide-y divide-mist-200">
        {data.map((m) => {
          const un = m.produto?.unidade ?? "";
          const delta = Number(m.saldo_posterior) - Number(m.saldo_anterior);
          return (
            <li key={m.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.95rem] text-deep-950">
                  <span className="font-semibold">{m.produto?.nome}</span> · {tipoMov[m.tipo]} · {m.motivo}
                </p>
                <p className="truncate text-sm text-mist-600">
                  {formatarDataHora(m.criado_em)} · {autor(m.responsavel_id, m.via_suporte)}
                  {m.via_suporte && <Selo tom="alerta" className="ml-2">suporte</Selo>}
                </p>
              </div>
              <div className="numeros shrink-0 text-right">
                <p className={cn("font-semibold", delta >= 0 ? "text-verde-700" : "text-deep-950")}>
                  {delta >= 0 ? "+" : "−"}
                  {formatarQuantidade(Math.abs(delta), un)}
                </p>
                <p className="text-sm text-mist-600">
                  {formatarQuantidade(Number(m.saldo_anterior), un)} → {formatarQuantidade(Number(m.saldo_posterior), un)}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    );
  } else if (aba === "precos") {
    let q = supabase
      .from("preco_pago")
      .select("id, quantidade, preco_unitario, pago_em, produto(nome, unidade), fornecedor(nome)")
      .eq("estabelecimento_id", est)
      .order("pago_em", { ascending: false })
      .limit(150);
    if (produto) q = q.eq("produto_id", produto);
    const { data } = await q;
    conteudo = !data?.length ? (
      <EstadoVazio icone={FileClock} titulo="Nenhuma compra registrada">Cada recebimento de pedido grava aqui o preço pago por item.</EstadoVazio>
    ) : (
      <ul className="divide-y divide-mist-200">
        {data.map((p) => (
          <li key={p.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.95rem] font-semibold text-deep-950">{p.produto?.nome}</p>
              <p className="truncate text-sm text-mist-600">
                {formatarDataHora(p.pago_em)} · {p.fornecedor?.nome} · {formatarQuantidade(Number(p.quantidade), p.produto?.unidade ?? "")}
              </p>
            </div>
            <p className="numeros shrink-0 text-right">
              <span className="block font-semibold text-deep-950">{formatarMoeda(Number(p.preco_unitario))}</span>
              <span className="block text-sm text-mist-600">{formatarMoeda(Number(p.preco_unitario) * Number(p.quantidade))}</span>
            </p>
          </li>
        ))}
      </ul>
    );
  } else {
    let q = supabase
      .from("log_auditoria")
      .select("id, tabela, operacao, registro_id, criado_em, autor_id, via_suporte, antes, depois")
      .eq("estabelecimento_id", est)
      .order("criado_em", { ascending: false })
      .limit(150);
    if (produto) q = q.eq("registro_id", produto);
    const { data } = await q;
    conteudo = !data?.length ? (
      <EstadoVazio icone={FileClock} titulo="Nenhuma alteração registrada">Mudanças em cadastros, cotações e pedidos ficam registradas aqui.</EstadoVazio>
    ) : (
      <ul className="divide-y divide-mist-200">
        {data.map((l) => (
          <li key={l.id} className="px-4 py-3 sm:px-5">
            <p className="text-[0.95rem] text-deep-950">
              <span className="font-semibold">{nomeOperacao[l.operacao] ?? l.operacao}</span> {nomeTabela[l.tabela] ?? l.tabela}
              {(() => {
                const r = resumoAlteracao(l.antes as Json, l.depois as Json);
                return r ? <span className="text-mist-700"> · {r}</span> : null;
              })()}
            </p>
            <p className="text-sm text-mist-600">
              {formatarDataHora(l.criado_em)} · {autor(l.autor_id, l.via_suporte)}
              {l.via_suporte && <Selo tom="alerta" className="ml-2">suporte</Selo>}
            </p>
          </li>
        ))}
      </ul>
    );
  }

  const href = (id: string) => `/historico?aba=${id}${produto ? `&produto=${produto}` : ""}`;

  return (
    <>
      <CabecalhoPagina
        titulo="Histórico"
        descricao={
          <span className="inline-flex items-center gap-1.5">
            <Lock aria-hidden className="size-4" />
            Registro permanente: nada aqui pode ser editado ou apagado.
          </span>
        }
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label="Tipo de registro" className="flex gap-1 overflow-x-auto rounded-2xl bg-mist-100 p-1">
          {abas.map((a) => (
            <Link
              key={a.id}
              href={href(a.id)}
              aria-current={aba === a.id ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center rounded-xl px-4 text-sm font-semibold transition-colors",
                aba === a.id ? "bg-white text-deep-950 shadow-macia" : "text-mist-600 hover:text-deep-900",
              )}
            >
              {a.rotulo}
            </Link>
          ))}
        </nav>
        <form className="sm:w-72">
          <input type="hidden" name="aba" value={aba} />
          <label>
            <span className="sr-only">Filtrar por produto</span>
            <SelectAuto name="produto" defaultValue={produto}>
              <option value="">Todos os produtos</option>
              {produtos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </SelectAuto>
          </label>
        </form>
      </div>
      <Painel>{conteudo}</Painel>
    </>
  );
}
