import { ArrowLeftRight, CircleCheck, ClipboardCheck, ClipboardList, Handshake, ShoppingCart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CabecalhoPagina, Dado, EstadoVazio, Painel } from "@/components/pagina";
import { BotaoLink } from "@/components/ui/button";
import { Selo } from "@/components/ui/selo";
import { listarAlertas } from "@/features/alertas/dados";
import { listarProdutos, mapaUsuarios, sugestaoReposicao } from "@/features/estoque/dados";
import { LinhaProduto } from "@/features/estoque/linha-produto";
import { BotaoPedirReposicao } from "@/features/estoque/pedir-reposicao";
import { comprasNoPeriodo, inicioDoMes, totalPedido } from "@/features/painel/dados";
import { exigirContexto } from "@/lib/contexto";
import { formatarData, formatarDataHora, formatarMoeda, formatarQuantidade } from "@/lib/format";

export const metadata: Metadata = { title: "Início" };

const linkLateral = "inline-flex min-h-11 items-center text-sm font-semibold text-flow-700 hover:underline";

export default async function PaginaInicio() {
  const ctx = await exigirContexto();
  return ctx.perfil === "gestor" ? <InicioGestor ctx={ctx} /> : <InicioEquipe ctx={ctx} />;
}

type Ctx = Awaited<ReturnType<typeof exigirContexto>>;

async function InicioGestor({ ctx }: { ctx: Ctx }) {
  const { supabase } = ctx;
  const est = ctx.estabelecimento.id;

  const [alertas, produtos, mes, { data: pedidos }, { data: solicitacoes }, { data: cotacoes }, usuarios] = await Promise.all([
    listarAlertas(supabase, est),
    listarProdutos(supabase, ctx),
    comprasNoPeriodo(supabase, est, inicioDoMes()),
    supabase
      .from("pedido")
      .select("id, criado_em, frete, fornecedor(nome), item_pedido(quantidade, preco_unitario)")
      .eq("estabelecimento_id", est)
      .eq("status", "aguardando_aprovacao")
      .order("criado_em"),
    supabase
      .from("solicitacao_reposicao")
      .select("id, criado_em, solicitado_por, observacao, produto(nome)")
      .eq("estabelecimento_id", est)
      .eq("status", "aberta")
      .order("criado_em", { ascending: false })
      .limit(5),
    supabase
      .from("cotacao")
      .select("id, criado_em, cotacao_fornecedor(respondido_em)")
      .eq("estabelecimento_id", est)
      .eq("status", "enviada")
      .order("criado_em", { ascending: false })
      .limit(5),
    mapaUsuarios(supabase, est),
  ]);

  const valorEstoque = produtos.reduce((s, p) => s + (p.custo ?? 0) * p.atual, 0);
  const semCusto = produtos.filter((p) => p.custo === null).length;
  const pedidosPendentes = pedidos ?? [];

  return (
    <>
      <CabecalhoPagina titulo="Início" descricao={ctx.estabelecimento.nome} />

      <dl className="mb-6 grid grid-cols-2 gap-x-6 gap-y-5 rounded-2xl border border-mist-200 bg-white px-5 py-4 shadow-macia lg:grid-cols-4 lg:divide-x lg:divide-mist-200 lg:px-0 [&>div]:lg:px-6">
        <Dado
          rotulo="Valor em estoque"
          valor={formatarMoeda(valorEstoque)}
          detalhe={semCusto > 0 ? `${semCusto} sem custo informado` : `${produtos.length} produtos`}
        />
        <Dado rotulo="Compras no mês" valor={formatarMoeda(mes.total)} detalhe={`frete ${formatarMoeda(mes.frete)}`} />
        <Dado
          rotulo="Itens em alerta"
          valor={<span className={alertas.length ? "text-amber-700" : undefined}>{alertas.length}</span>}
          detalhe={alertas.length ? "no mínimo ou abaixo" : "tudo acima do mínimo"}
        />
        <Dado
          rotulo="Aguardando aprovação"
          valor={pedidosPendentes.length}
          detalhe={pedidosPendentes.length ? formatarMoeda(pedidosPendentes.reduce((s, p) => s + totalPedido(p.item_pedido, p.frete), 0)) : "nenhum pedido"}
        />
      </dl>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <Painel
          titulo="Abaixo do mínimo"
          acao={
            alertas.length > 0 && (
              <BotaoLink href="/cotacoes/nova?alerta=1" tamanho="pequeno">
                <Handshake aria-hidden />
                Gerar cotação
              </BotaoLink>
            )
          }
        >
          {alertas.length === 0 ? (
            <EstadoVazio icone={CircleCheck} titulo="Nenhum item em alerta">
              Os níveis estão acima do mínimo. Quando algum cruzar a linha, ele aparece aqui.
            </EstadoVazio>
          ) : (
            <>
              <ul className="divide-y divide-mist-200">
                {alertas.slice(0, 8).map((p) => (
                  <li key={p.id}>
                    <LinhaProduto
                      produto={p}
                      href={`/estoque/${p.id}`}
                      lateral={p.solicitado ? <Selo tom="info" className="hidden sm:inline-flex">Solicitado</Selo> : undefined}
                    />
                  </li>
                ))}
              </ul>
              {alertas.length > 8 && (
                <div className="border-t border-mist-200 px-5 py-2">
                  <Link href="/alertas" className={linkLateral}>
                    Ver os {alertas.length} itens em alerta
                  </Link>
                </div>
              )}
            </>
          )}
        </Painel>

        <div className="space-y-5">
          <Painel titulo="Aprovações pendentes" acao={<Link href="/pedidos" className={linkLateral}>Pedidos</Link>}>
            {pedidosPendentes.length === 0 ? (
              <p className="px-5 py-6 text-sm text-mist-600">Nenhum pedido aguardando aprovação.</p>
            ) : (
              <ul className="divide-y divide-mist-200">
                {pedidosPendentes.map((p) => (
                  <li key={p.id}>
                    <Link href={`/pedidos#${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-mist-50 sm:px-5">
                      <ShoppingCart aria-hidden className="size-5 shrink-0 text-flow-600" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.95rem] font-semibold text-deep-950">{p.fornecedor?.nome}</span>
                        <span className="block text-sm text-mist-600">
                          {p.item_pedido.length} {p.item_pedido.length === 1 ? "item" : "itens"} · {formatarData(p.criado_em)}
                        </span>
                      </span>
                      <span className="numeros shrink-0 font-semibold text-deep-950">{formatarMoeda(totalPedido(p.item_pedido, p.frete))}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Painel>

          <Painel titulo="Solicitações da equipe" acao={<Link href="/solicitacoes" className={linkLateral}>Todas</Link>}>
            {(solicitacoes ?? []).length === 0 ? (
              <p className="px-5 py-6 text-sm text-mist-600">Nenhuma solicitação aberta.</p>
            ) : (
              <ul className="divide-y divide-mist-200">
                {(solicitacoes ?? []).map((s) => (
                  <li key={s.id} className="flex gap-3 px-4 py-3 sm:px-5">
                    <ClipboardList aria-hidden className="mt-0.5 size-5 shrink-0 text-amber-600" />
                    <div className="min-w-0">
                      <p className="truncate text-[0.95rem] font-semibold text-deep-950">{s.produto?.nome}</p>
                      <p className="truncate text-sm text-mist-600">
                        {usuarios.get(s.solicitado_por) ?? "Equipe"} · {formatarDataHora(s.criado_em)}
                      </p>
                      {s.observacao && <p className="mt-0.5 truncate text-sm text-deep-900">“{s.observacao}”</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Painel>

          <Painel titulo="Cotações em andamento" acao={<Link href="/cotacoes" className={linkLateral}>Cotações</Link>}>
            {(cotacoes ?? []).length === 0 ? (
              <p className="px-5 py-6 text-sm text-mist-600">Nenhuma cotação aguardando resposta.</p>
            ) : (
              <ul className="divide-y divide-mist-200">
                {(cotacoes ?? []).map((c) => {
                  const respondidas = c.cotacao_fornecedor.filter((f) => f.respondido_em).length;
                  return (
                    <li key={c.id}>
                      <Link href={`/cotacoes/${c.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-mist-50 sm:px-5">
                        <span className="min-w-0">
                          <span className="block text-[0.95rem] text-deep-950">Cotação de {formatarData(c.criado_em)}</span>
                          {respondidas > 0 && (
                            <span className="block text-sm font-semibold text-flow-700">Pronta para gerar pedido</span>
                          )}
                        </span>
                        <Selo tom={respondidas ? "info" : "neutro"}>
                          {respondidas} de {c.cotacao_fornecedor.length} responderam
                        </Selo>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Painel>
        </div>
      </div>
    </>
  );
}

async function InicioEquipe({ ctx }: { ctx: Ctx }) {
  const { supabase } = ctx;
  const [alertas, { data: minhas }] = await Promise.all([
    listarAlertas(supabase, ctx.estabelecimento.id),
    supabase
      .from("solicitacao_reposicao")
      .select("id, status, criado_em, quantidade_sugerida, produto(nome, unidade)")
      .eq("solicitado_por", ctx.usuarioId)
      .order("criado_em", { ascending: false })
      .limit(5),
  ]);

  return (
    <>
      <CabecalhoPagina titulo="Início" descricao={ctx.estabelecimento.nome} />
      <div className="mb-6 grid grid-cols-2 gap-2 sm:flex">
        <BotaoLink href="/estoque/movimentar" tamanho="grande" className="col-span-2 sm:col-span-1">
          <ArrowLeftRight aria-hidden />
          Movimentar estoque
        </BotaoLink>
        <BotaoLink href="/estoque/movimentar?tipo=contagem" variante="secundario" tamanho="grande">
          <ClipboardCheck aria-hidden />
          Contagem
        </BotaoLink>
        <BotaoLink href="/solicitacoes" variante="secundario" tamanho="grande">
          <ClipboardList aria-hidden />
          Solicitar
        </BotaoLink>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <Painel titulo={alertas.length ? `Abaixo do mínimo (${alertas.length})` : "Abaixo do mínimo"}>
          {alertas.length === 0 ? (
            <EstadoVazio icone={CircleCheck} titulo="Nenhum item em alerta">
              Os níveis estão acima do mínimo.
            </EstadoVazio>
          ) : (
            <ul className="divide-y divide-mist-200">
              {alertas.map((p) => (
                <li key={p.id} className="px-4 py-3.5 sm:px-5">
                  <LinhaProduto produto={p} className="p-0 sm:p-0" />
                  <div className="mt-3 flex justify-end">
                    {p.solicitado ? (
                      <Selo tom="info">Reposição já solicitada</Selo>
                    ) : (
                      <BotaoPedirReposicao produtoId={p.id} sugerida={sugestaoReposicao(p.atual, p.minimo)} />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Painel>

        <Painel titulo="Minhas solicitações">
          {(minhas ?? []).length === 0 ? (
            <p className="px-5 py-6 text-sm text-mist-600">Você ainda não pediu reposição.</p>
          ) : (
            <ul className="divide-y divide-mist-200">
              {(minhas ?? []).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                  <div className="min-w-0">
                    <p className="truncate text-[0.95rem] text-deep-950">{s.produto?.nome}</p>
                    <p className="text-sm text-mist-600">
                      {formatarData(s.criado_em)}
                      {s.quantidade_sugerida && s.produto && ` · ${formatarQuantidade(Number(s.quantidade_sugerida), s.produto.unidade)}`}
                    </p>
                  </div>
                  <Selo tom={s.status === "aberta" ? "alerta" : s.status === "atendida" ? "sucesso" : "neutro"}>
                    {s.status === "aberta" ? "Aberta" : s.status === "atendida" ? "Atendida" : "Recusada"}
                  </Selo>
                </li>
              ))}
            </ul>
          )}
        </Painel>
      </div>
    </>
  );
}
