import { Check, PackageCheck, ShoppingCart, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BotaoEnviar, FormularioAcao } from "@/components/formulario";
import { CabecalhoPagina, EstadoVazio, Painel } from "@/components/pagina";
import { BotaoLink } from "@/components/ui/button";
import { Input } from "@/components/ui/campo";
import { Selo } from "@/components/ui/selo";
import { mapaUsuarios } from "@/features/estoque/dados";
import { totalPedido } from "@/features/painel/dados";
import { cancelarPedido, decidirPedido, receberPedido } from "@/features/pedidos/acoes";
import { comparativoDosPedidos } from "@/features/pedidos/comparativo";
import { ComparativoPrecos } from "@/features/pedidos/comparativo-precos";
import { envioDosPedidos } from "@/features/pedidos/dados";
import { EnviarPedido } from "@/features/pedidos/enviar-pedido";
import { exigirGestor } from "@/lib/contexto";
import { emailConfigurado } from "@/lib/email";
import { formatarData, formatarDataHora, formatarMoeda, formatarQuantidade } from "@/lib/format";

export const metadata: Metadata = { title: "Pedidos" };

const status = {
  aguardando_aprovacao: { rotulo: "Aguardando aprovação", tom: "alerta" },
  aprovado: { rotulo: "Aprovado · a receber", tom: "info" },
  recebido: { rotulo: "Recebido", tom: "sucesso" },
  recusado: { rotulo: "Recusado", tom: "neutro" },
  cancelado: { rotulo: "Cancelado", tom: "neutro" },
} as const;

const ordem = ["aguardando_aprovacao", "aprovado", "recebido", "recusado", "cancelado"] as const;

export default async function PaginaPedidos({ searchParams }: { searchParams: Promise<{ gerados?: string }> }) {
  const { gerados } = await searchParams;
  const ctx = await exigirGestor();
  const { supabase } = ctx;
  const [{ data }, usuarios] = await Promise.all([
    supabase
      .from("pedido")
      .select(
        "id, status, criado_em, recebido_em, recebido_por, enviado_fornecedor_em, enviado_fornecedor_canal, enviado_fornecedor_por, frete, cotacao_id, fornecedor_id, fornecedor(nome, prazo_entrega_dias), item_pedido(id, produto_id, quantidade, preco_unitario, produto(nome, unidade)), aprovacao(decisao, decidido_em, decidido_por, observacao)",
      )
      .eq("estabelecimento_id", ctx.estabelecimento.id)
      .order("criado_em", { ascending: false })
      .limit(60),
    mapaUsuarios(supabase, ctx.estabelecimento.id),
  ]);
  const pedidos = (data ?? []).sort((a, b) => ordem.indexOf(a.status) - ordem.indexOf(b.status));
  const [comparativos, envios] = await Promise.all([
    comparativoDosPedidos(supabase, pedidos.filter((p) => p.status === "aguardando_aprovacao")),
    envioDosPedidos(
      supabase,
      ctx.estabelecimento.nome,
      pedidos.filter((p) => p.status === "aprovado").map((p) => p.id),
    ),
  ]);
  const emailAutomatico = emailConfigurado();
  const canalTexto = { whatsapp: "WhatsApp", email: "e-mail", link: "mensagem copiada" } as const;
  const situacaoEnvio = (p: (typeof pedidos)[number]) =>
    p.enviado_fornecedor_em
      ? `Enviado ao fornecedor por ${canalTexto[p.enviado_fornecedor_canal ?? "link"]} em ${formatarDataHora(p.enviado_fornecedor_em)}${
          p.enviado_fornecedor_por ? ` por ${usuarios.get(p.enviado_fornecedor_por) ?? "gestor"}` : ""
        }.`
      : null;

  return (
    <>
      <CabecalhoPagina titulo="Pedidos" descricao="Compras geradas pelas cotações. Aprove, receba e o estoque se atualiza sozinho." />
      {gerados && (
        <p role="status" className="mb-4 rounded-xl bg-verde-50 px-4 py-3 text-[0.95rem] text-verde-700">
          {gerados === "1" ? "1 pedido gerado" : `${gerados} pedidos gerados`} e aguardando aprovação.
        </p>
      )}
      {ctx.suporte && (
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-[0.95rem] text-amber-800">
          Em sessão de suporte é possível consultar pedidos, mas a aprovação é exclusiva do gestor.
        </p>
      )}

      {pedidos.length === 0 ? (
        <Painel>
          <EstadoVazio icone={ShoppingCart} titulo="Nenhum pedido" acao={<BotaoLink href="/cotacoes">Ver cotações</BotaoLink>}>
            Os pedidos nascem da comparação de uma cotação: escolha o fornecedor de cada item e gere os pedidos.
          </EstadoVazio>
        </Painel>
      ) : (
        <div className="space-y-4">
          {pedidos.map((p) => {
            const st = status[p.status];
            const total = totalPedido(p.item_pedido, p.frete);
            const decisao = p.aprovacao[0];
            return (
              <Painel key={p.id} as="section" className="scroll-mt-24">
                <div id={p.id} className="flex flex-wrap items-start justify-between gap-3 border-b border-mist-200 px-4 py-3.5 sm:px-5">
                  <div className="min-w-0">
                    <h2 className="font-semibold text-deep-950">{p.fornecedor?.nome}</h2>
                    <p className="mt-0.5 text-sm text-mist-600">
                      Gerado em {formatarData(p.criado_em)}
                      {p.cotacao_id && (
                        <>
                          {" · "}
                          <Link href={`/cotacoes/${p.cotacao_id}`} className="font-medium text-flow-700 hover:underline">
                            ver cotação
                          </Link>
                        </>
                      )}
                      {p.fornecedor?.prazo_entrega_dias != null && ` · entrega em até ${p.fornecedor.prazo_entrega_dias} dias`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Selo tom={st.tom}>{st.rotulo}</Selo>
                    <p className="numeros text-lg font-semibold text-deep-950">{formatarMoeda(total)}</p>
                  </div>
                </div>

                <ul className="divide-y divide-mist-200 text-[0.95rem]">
                  {p.item_pedido.map((i) => (
                    <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5">
                      <span className="min-w-0 truncate text-deep-950">{i.produto?.nome}</span>
                      <span className="numeros shrink-0 text-right text-mist-700">
                        {formatarQuantidade(Number(i.quantidade), i.produto?.unidade ?? "")} × {formatarMoeda(Number(i.preco_unitario))}
                        <span className="ml-3 inline-block min-w-24 font-semibold text-deep-950">
                          {formatarMoeda(Number(i.quantidade) * Number(i.preco_unitario))}
                        </span>
                      </span>
                    </li>
                  ))}
                  <li className="flex justify-between px-4 py-2.5 text-mist-700 sm:px-5">
                    <span>Frete</span>
                    <span className="numeros font-semibold text-deep-950">{formatarMoeda(Number(p.frete))}</span>
                  </li>
                </ul>

                {decisao && (
                  <p className="border-t border-mist-200 px-4 py-2.5 text-sm text-mist-600 sm:px-5">
                    {decisao.decisao === "aprovado" ? "Aprovado" : "Recusado"} por {usuarios.get(decisao.decidido_por) ?? "gestor"} em{" "}
                    {formatarDataHora(decisao.decidido_em)}
                    {decisao.observacao && ` · “${decisao.observacao}”`}
                  </p>
                )}
                {p.recebido_em && (
                  <p className="border-t border-mist-200 px-4 py-2.5 text-sm text-mist-600 sm:px-5">
                    Recebido em {formatarDataHora(p.recebido_em)}
                    {p.recebido_por && <> por <span className="font-medium text-deep-900">{usuarios.get(p.recebido_por) ?? "usuário removido"}</span></>}
                    {p.status === "recebido" && situacaoEnvio(p) && ` · ${situacaoEnvio(p)}`}
                  </p>
                )}

                {p.status === "aguardando_aprovacao" && <ComparativoPrecos itens={comparativos.get(p.id) ?? []} />}

                {p.status === "aprovado" && envios.get(p.id) && !ctx.suporte && (
                  <EnviarPedido envio={envios.get(p.id)!} emailAutomatico={emailAutomatico} situacao={situacaoEnvio(p)} />
                )}

                {p.status === "aguardando_aprovacao" && !ctx.suporte && (
                  <div className="flex flex-col gap-2 border-t border-mist-200 bg-mist-50/60 px-4 py-3 sm:flex-row sm:items-start sm:px-5">
                    <FormularioAcao acao={decidirPedido} className="flex flex-1 flex-col gap-2 sm:flex-row">
                      <input type="hidden" name="pedido" value={p.id} />
                      <label className="flex-1">
                        <span className="sr-only">Observação</span>
                        <Input name="observacao" placeholder="Observação (opcional)" />
                      </label>
                      <div className="flex gap-2">
                        <BotaoEnviar name="decisao" value="recusado" variante="secundario" className="flex-1" pendente="Salvando…">
                          <X aria-hidden />
                          Recusar
                        </BotaoEnviar>
                        <BotaoEnviar name="decisao" value="aprovado" className="flex-1" pendente="Salvando…">
                          <Check aria-hidden />
                          Aprovar
                        </BotaoEnviar>
                      </div>
                    </FormularioAcao>
                  </div>
                )}

                {p.status === "aprovado" && (
                  <div className="flex flex-wrap justify-end gap-2 border-t border-mist-200 bg-mist-50/60 px-4 py-3 sm:px-5">
                    <FormularioAcao acao={cancelarPedido} confirmar="Cancelar este pedido aprovado?">
                      <input type="hidden" name="pedido" value={p.id} />
                      <BotaoEnviar variante="fantasma" pendente="Cancelando…">
                        Cancelar pedido
                      </BotaoEnviar>
                    </FormularioAcao>
                    <FormularioAcao acao={receberPedido} confirmar="Confirmar que a mercadoria chegou? As quantidades entram no estoque.">
                      <input type="hidden" name="pedido" value={p.id} />
                      <BotaoEnviar pendente="Registrando…">
                        <PackageCheck aria-hidden />
                        Registrar recebimento
                      </BotaoEnviar>
                    </FormularioAcao>
                  </div>
                )}
              </Painel>
            );
          })}
        </div>
      )}
    </>
  );
}
