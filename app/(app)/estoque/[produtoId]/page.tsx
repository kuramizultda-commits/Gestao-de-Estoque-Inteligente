import { ArrowLeft, ArrowLeftRight, ClipboardCheck, Handshake, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarraNivel, SituacaoTexto } from "@/components/nivel";
import { CabecalhoPagina, Dado, Painel } from "@/components/pagina";
import { BotaoLink } from "@/components/ui/button";
import { Selo } from "@/components/ui/selo";
import { mapaUsuarios, sugestaoReposicao } from "@/features/estoque/dados";
import { FormPedirReposicao } from "@/features/estoque/pedir-reposicao";
import { exigirContexto } from "@/lib/contexto";
import { formatarData, formatarDataHora, formatarMoeda, formatarQuantidade } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Produto" };

const nomeTipo = { entrada: "Entrada", saida: "Saída", ajuste: "Ajuste" } as const;

export default async function PaginaProdutoEstoque({ params }: { params: Promise<{ produtoId: string }> }) {
  const { produtoId } = await params;
  const ctx = await exigirContexto();
  const { supabase } = ctx;
  const gestor = ctx.perfil === "gestor";

  const { data: produto } = await supabase
    .from("produto")
    .select("id, nome, unidade, estoque_atual, estoque_minimo, ativo, categoria(nome)")
    .eq("id", produtoId)
    .maybeSingle();
  if (!produto) notFound();

  const atual = Number(produto.estoque_atual);
  const minimo = Number(produto.estoque_minimo);

  const [{ data: solicitacao }, custo, movimentos, precos, usuarios] = await Promise.all([
    supabase
      .from("solicitacao_reposicao")
      .select("id, criado_em, quantidade_sugerida")
      .eq("produto_id", produtoId)
      .eq("status", "aberta")
      .limit(1)
      .maybeSingle(),
    gestor ? supabase.from("produto_custo").select("custo_unitario, atualizado_em").eq("produto_id", produtoId).maybeSingle() : null,
    gestor
      ? supabase
          .from("movimentacao")
          .select("id, tipo, quantidade, saldo_posterior, motivo, criado_em, responsavel_id, via_suporte")
          .eq("produto_id", produtoId)
          .order("criado_em", { ascending: false })
          .limit(12)
      : null,
    gestor
      ? supabase
          .from("preco_pago")
          .select("id, preco_unitario, quantidade, pago_em, fornecedor(nome)")
          .eq("produto_id", produtoId)
          .order("pago_em", { ascending: false })
          .limit(6)
      : null,
    gestor ? mapaUsuarios(supabase, ctx.estabelecimento.id) : null,
  ]);
  const custoUnitario = custo?.data ? Number(custo.data.custo_unitario) : null;

  return (
    <>
      <CabecalhoPagina
        voltar={
          <Link href="/estoque" className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-mist-700 hover:text-deep-950">
            <ArrowLeft aria-hidden className="size-4" />
            Estoque
          </Link>
        }
        titulo={produto.nome}
        descricao={
          <span className="flex flex-wrap items-center gap-2">
            {produto.categoria?.nome ?? "Sem categoria"} · unidade {produto.unidade}
            {!produto.ativo && <Selo>Inativo</Selo>}
          </span>
        }
        acoes={
          gestor && (
            <BotaoLink href={`/produtos/${produto.id}`} variante="secundario">
              <Pencil aria-hidden />
              Editar cadastro
            </BotaoLink>
          )
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
        <div className="space-y-5">
          <Painel className="p-4 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <p className="numeros font-display text-4xl font-semibold tracking-tight text-deep-950">
                {formatarQuantidade(atual, produto.unidade)}
              </p>
              <SituacaoTexto atual={atual} minimo={minimo} />
            </div>
            <BarraNivel className="mt-4" tamanho="grande" atual={atual} minimo={minimo} unidade={produto.unidade} />
            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-mist-200 pt-4 sm:grid-cols-3">
              <Dado rotulo="Estoque mínimo" valor={formatarQuantidade(minimo, produto.unidade)} />
              {gestor && (
                <Dado
                  rotulo="Custo unitário"
                  valor={custoUnitario !== null ? formatarMoeda(custoUnitario) : "Não informado"}
                  detalhe={custo?.data && `desde ${formatarData(custo.data.atualizado_em)}`}
                />
              )}
              {gestor && custoUnitario !== null && <Dado rotulo="Valor em estoque" valor={formatarMoeda(custoUnitario * atual)} />}
            </dl>
            <div className="mt-5 grid grid-cols-2 gap-2 sm:flex">
              <BotaoLink href={`/estoque/movimentar?produto=${produto.id}`}>
                <ArrowLeftRight aria-hidden />
                Movimentar
              </BotaoLink>
              <BotaoLink href={`/estoque/movimentar?produto=${produto.id}&tipo=contagem`} variante="secundario">
                <ClipboardCheck aria-hidden />
                Contar
              </BotaoLink>
              {gestor && (
                <BotaoLink href={`/cotacoes/nova?produtos=${produto.id}`} variante="secundario" className="col-span-2 sm:col-span-1">
                  <Handshake aria-hidden />
                  Cotar
                </BotaoLink>
              )}
            </div>
          </Painel>

          {gestor && movimentos && (
            <Painel titulo="Últimas movimentações" acao={<Link href={`/historico?produto=${produto.id}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-flow-700 hover:underline">Ver histórico</Link>}>
              {(movimentos.data ?? []).length === 0 ? (
                <p className="px-5 py-8 text-center text-mist-600">Nenhuma movimentação registrada.</p>
              ) : (
                <ul className="divide-y divide-mist-200">
                  {(movimentos.data ?? []).map((m) => {
                    const qtd = Number(m.quantidade);
                    const sinal = m.tipo === "saida" ? -qtd : qtd;
                    return (
                      <li key={m.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[0.95rem] text-deep-950">
                            {nomeTipo[m.tipo]} · {m.motivo}
                          </p>
                          <p className="truncate text-sm text-mist-600">
                            {formatarDataHora(m.criado_em)} · {m.via_suporte ? "Suporte KuraMizu" : (usuarios?.get(m.responsavel_id) ?? "Usuário")}
                          </p>
                        </div>
                        <div className="numeros shrink-0 text-right">
                          <p className={cn("font-semibold", sinal < 0 ? "text-deep-950" : "text-verde-700")}>
                            {sinal > 0 ? "+" : "−"}
                            {formatarQuantidade(Math.abs(sinal), produto.unidade)}
                          </p>
                          <p className="text-sm text-mist-600">saldo {formatarQuantidade(Number(m.saldo_posterior), produto.unidade)}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Painel>
          )}
        </div>

        <div className="space-y-5">
          <Painel titulo="Reposição" className="p-0">
            <div className="p-4 sm:p-5">
              {solicitacao ? (
                <p className="text-[0.95rem] text-deep-900">
                  Solicitação aberta desde {formatarDataHora(solicitacao.criado_em)}
                  {solicitacao.quantidade_sugerida && ` (${formatarQuantidade(Number(solicitacao.quantidade_sugerida), produto.unidade)})`}.{" "}
                  <Link href="/solicitacoes" className="font-semibold text-flow-700 hover:underline">
                    Ver solicitações
                  </Link>
                </p>
              ) : (
                <FormPedirReposicao produtoId={produto.id} unidade={produto.unidade} sugerida={sugestaoReposicao(atual, minimo)} />
              )}
            </div>
          </Painel>

          {gestor && precos && (
            <Painel titulo="Preços pagos">
              {(precos.data ?? []).length === 0 ? (
                <p className="px-5 py-6 text-center text-sm text-mist-600">Sem compras registradas.</p>
              ) : (
                <ul className="divide-y divide-mist-200">
                  {(precos.data ?? []).map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                      <div className="min-w-0">
                        <p className="truncate text-[0.95rem] text-deep-950">{p.fornecedor?.nome}</p>
                        <p className="text-sm text-mist-600">
                          {formatarData(p.pago_em)} · {formatarQuantidade(Number(p.quantidade), produto.unidade)}
                        </p>
                      </div>
                      <p className="numeros shrink-0 font-semibold text-deep-950">{formatarMoeda(Number(p.preco_unitario))}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Painel>
          )}
        </div>
      </div>
    </>
  );
}
