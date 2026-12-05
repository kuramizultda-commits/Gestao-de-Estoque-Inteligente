import { Clock, MailCheck, Hourglass } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoEnviar, FormularioAcao } from "@/components/formulario";
import { CabecalhoPagina, EstadoVazio, LinkVoltar, Painel } from "@/components/pagina";
import { Selo } from "@/components/ui/selo";
import { mudarStatusCotacao } from "@/features/cotacoes/acoes";
import { Comparativo, RenovarLink, type RespostaComparativo } from "@/features/cotacoes/comparativo";
import { statusCotacao } from "@/features/cotacoes/status";
import { exigirGestor } from "@/lib/contexto";
import { formatarData, formatarDataHora } from "@/lib/format";

export const metadata: Metadata = { title: "Cotação" };

export default async function PaginaCotacao({ params }: { params: Promise<{ cotacaoId: string }> }) {
  const { cotacaoId } = await params;
  const ctx = await exigirGestor();
  const { supabase } = ctx;

  const [{ data: cotacao }, { data: itens }, { data: convidados }, { data: respostas }, { data: precos }, { data: pedidos }] =
    await Promise.all([
      supabase.from("cotacao").select("id, status, criado_em").eq("id", cotacaoId).maybeSingle(),
      supabase.from("item_cotacao").select("id, quantidade, produto(nome, unidade)").eq("cotacao_id", cotacaoId),
      supabase
        .from("cotacao_fornecedor")
        .select("id, enviado_em, respondido_em, expira_em, fornecedor(id, nome)")
        .eq("cotacao_id", cotacaoId),
      supabase
        .from("resposta_fornecedor")
        .select("id, frete, prazo_entrega_dias, pedido_minimo, observacao, cotacao_fornecedor(fornecedor_id)")
        .eq("cotacao_id", cotacaoId),
      supabase.from("item_resposta").select("resposta_id, item_cotacao_id, preco_unitario").eq("cotacao_id", cotacaoId),
      supabase.from("pedido").select("id, status, fornecedor(nome)").eq("cotacao_id", cotacaoId),
    ]);
  if (!cotacao) notFound();

  const listaItens = (itens ?? [])
    .map((i) => ({ id: i.id, produto: i.produto?.nome ?? "Produto", unidade: i.produto?.unidade ?? "", quantidade: Number(i.quantidade) }))
    .sort((a, b) => a.produto.localeCompare(b.produto, "pt-BR"));
  const nomeFornecedor = new Map((convidados ?? []).map((c) => [c.fornecedor?.id, c.fornecedor?.nome ?? "Fornecedor"]));
  const comparativo: RespostaComparativo[] = (respostas ?? [])
    .map((r) => {
      const fornecedorId = r.cotacao_fornecedor?.fornecedor_id ?? "";
      return {
        fornecedorId,
        nome: nomeFornecedor.get(fornecedorId) ?? "Fornecedor",
        frete: Number(r.frete),
        prazo: r.prazo_entrega_dias,
        pedidoMinimo: r.pedido_minimo !== null ? Number(r.pedido_minimo) : null,
        observacao: r.observacao,
        precos: Object.fromEntries(
          (precos ?? [])
            .filter((p) => p.resposta_id === r.id)
            .map((p) => [p.item_cotacao_id, p.preco_unitario !== null ? Number(p.preco_unitario) : null]),
        ),
      };
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  const aberta = cotacao.status === "enviada";
  const st = statusCotacao[cotacao.status];
  const agora = new Date();

  return (
    <>
      <CabecalhoPagina
        voltar={<LinkVoltar href="/cotacoes">Cotações</LinkVoltar>}
        titulo={`Cotação de ${formatarData(cotacao.criado_em)}`}
        descricao={
          <span className="flex flex-wrap items-center gap-2">
            <Selo tom={st.tom}>{st.rotulo}</Selo>
            {listaItens.length} {listaItens.length === 1 ? "item" : "itens"} · {(convidados ?? []).length} fornecedores
          </span>
        }
        acoes={
          aberta && (
            <FormularioAcao acao={mudarStatusCotacao} confirmar="Encerrar a cotação sem gerar pedidos? Os links deixam de aceitar respostas.">
              <input type="hidden" name="cotacao" value={cotacao.id} />
              <input type="hidden" name="status" value="encerrada" />
              <BotaoEnviar variante="secundario" pendente="Encerrando…">
                Encerrar sem pedido
              </BotaoEnviar>
            </FormularioAcao>
          )
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
        <div className="min-w-0">
          {comparativo.length === 0 ? (
            <Painel>
              <EstadoVazio icone={Hourglass} titulo="Aguardando respostas">
                O comparativo aparece assim que o primeiro fornecedor responder pelo link.
              </EstadoVazio>
            </Painel>
          ) : (
            <Comparativo cotacaoId={cotacao.id} itens={listaItens} respostas={comparativo} editavel={aberta} />
          )}
          {(pedidos ?? []).length > 0 && (
            <Painel titulo="Pedidos gerados" className="mt-5">
              <ul className="divide-y divide-mist-200">
                {(pedidos ?? []).map((p) => (
                  <li key={p.id}>
                    <Link href={`/pedidos#${p.id}`} className="flex min-h-12 items-center justify-between gap-3 px-4 py-2 hover:bg-mist-50 sm:px-5">
                      <span className="font-semibold text-deep-950">{p.fornecedor?.nome}</span>
                      <Selo tom="info">Ver pedido</Selo>
                    </Link>
                  </li>
                ))}
              </ul>
            </Painel>
          )}
        </div>

        <Painel titulo="Fornecedores convidados" as="aside">
          <ul className="divide-y divide-mist-200">
            {(convidados ?? []).map((c) => {
              const vencido = !c.respondido_em && new Date(c.expira_em) <= agora;
              return (
                <li key={c.id} className="px-4 py-3.5 sm:px-5">
                  <p className="font-semibold text-deep-950">{c.fornecedor?.nome}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-mist-600">
                    {c.respondido_em ? (
                      <>
                        <MailCheck aria-hidden className="size-4 text-verde-700" />
                        Respondeu em {formatarDataHora(c.respondido_em)}
                      </>
                    ) : vencido ? (
                      <>
                        <Clock aria-hidden className="size-4 text-amber-700" />
                        Link vencido em {formatarData(c.expira_em)}
                      </>
                    ) : (
                      <>
                        <Hourglass aria-hidden className="size-4" />
                        {c.enviado_em ? `Enviado em ${formatarDataHora(c.enviado_em)}` : "Link ainda não enviado"} · vale até{" "}
                        {formatarData(c.expira_em)}
                      </>
                    )}
                  </p>
                  {aberta && !c.respondido_em && (
                    <div className="mt-2">
                      <RenovarLink cotacaoFornecedorId={c.id} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Painel>
      </div>
    </>
  );
}
