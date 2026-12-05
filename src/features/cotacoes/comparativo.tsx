"use client";

import { RefreshCw, TriangleAlert } from "lucide-react";
import { useActionState, useMemo, useState } from "react";
import { BotaoEnviar, MensagemErro } from "@/components/formulario";
import { Painel } from "@/components/pagina";
import type { Resultado } from "@/lib/acoes";
import { formatarMoeda, formatarQuantidade } from "@/lib/format";
import { cn } from "@/lib/utils";
import { gerarPedidos, renovarLink, type LinkFornecedor } from "./acoes";
import { LinhaLink } from "./links-fornecedores";

export type ItemComparativo = { id: string; produto: string; unidade: string; quantidade: number };
export type RespostaComparativo = {
  fornecedorId: string;
  nome: string;
  frete: number;
  prazo: number | null;
  pedidoMinimo: number | null;
  observacao: string | null;
  precos: Record<string, number | null>;
};

export function Comparativo({
  cotacaoId,
  itens,
  respostas,
  editavel,
}: {
  cotacaoId: string;
  itens: ItemComparativo[];
  respostas: RespostaComparativo[];
  editavel: boolean;
}) {
  const [estado, enviar] = useActionState<Resultado<unknown>, FormData>(gerarPedidos, { ok: true });

  // Menor e maior preço por item, entre quem cotou.
  const extremos = useMemo(() => {
    const m = new Map<string, { menor: number; maior: number; fornecedor: string }>();
    for (const item of itens) {
      for (const r of respostas) {
        const preco = r.precos[item.id];
        if (preco === null || preco === undefined) continue;
        const atual = m.get(item.id);
        if (!atual) m.set(item.id, { menor: preco, maior: preco, fornecedor: r.fornecedorId });
        else {
          if (preco < atual.menor) Object.assign(atual, { menor: preco, fornecedor: r.fornecedorId });
          atual.maior = Math.max(atual.maior, preco);
        }
      }
    }
    return m;
  }, [itens, respostas]);

  const [escolha, setEscolha] = useState<Record<string, string>>(() =>
    Object.fromEntries(itens.map((i) => [i.id, extremos.get(i.id)?.fornecedor ?? ""])),
  );

  const resumo = useMemo(() => {
    const porFornecedor = new Map<string, number>();
    let economia = 0;
    for (const item of itens) {
      const f = escolha[item.id];
      const r = respostas.find((x) => x.fornecedorId === f);
      const preco = r?.precos[item.id];
      if (!r || preco === null || preco === undefined) continue;
      porFornecedor.set(f, (porFornecedor.get(f) ?? 0) + preco * item.quantidade);
      economia += ((extremos.get(item.id)?.maior ?? preco) - preco) * item.quantidade;
    }
    const linhas = [...porFornecedor].map(([id, subtotal]) => {
      const r = respostas.find((x) => x.fornecedorId === id)!;
      return { id, nome: r.nome, subtotal, frete: r.frete, abaixoMinimo: r.pedidoMinimo !== null && subtotal < r.pedidoMinimo, minimo: r.pedidoMinimo };
    });
    return { linhas, total: linhas.reduce((s, l) => s + l.subtotal + l.frete, 0), economia };
  }, [escolha, itens, respostas, extremos]);

  const subtotal = (r: RespostaComparativo) =>
    itens.reduce((s, i) => s + (r.precos[i.id] ?? 0) * i.quantidade, 0);
  const cotados = (r: RespostaComparativo) => itens.filter((i) => r.precos[i.id] !== null && r.precos[i.id] !== undefined).length;

  return (
    <form action={enviar} className="space-y-5">
      <input type="hidden" name="cotacao" value={cotacaoId} />
      <Painel titulo="Comparativo de preços">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-left text-[0.95rem]">
            <thead>
              <tr className="border-b border-mist-200 align-bottom">
                <th scope="col" className="sticky left-0 z-10 bg-white px-4 py-3 text-sm font-medium text-mist-600 sm:px-5">
                  Item
                </th>
                {respostas.map((r) => (
                  <th key={r.fornecedorId} scope="col" className="min-w-40 px-3 py-3 text-right">
                    <span className="block font-semibold text-deep-950">{r.nome}</span>
                    <span className="block text-xs font-normal text-mist-600">
                      {cotados(r)} de {itens.length} itens
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-mist-200">
              {itens.map((item) => {
                const ext = extremos.get(item.id);
                return (
                  <tr key={item.id}>
                    <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-3 text-left font-normal sm:px-5">
                      <span className="block font-semibold text-deep-950">{item.produto}</span>
                      <span className="numeros block text-sm text-mist-600">{formatarQuantidade(item.quantidade, item.unidade)}</span>
                    </th>
                    {respostas.map((r) => {
                      const preco = r.precos[item.id];
                      const tem = preco !== null && preco !== undefined;
                      const menor = tem && ext && preco === ext.menor && respostas.length > 1;
                      const marcado = escolha[item.id] === r.fornecedorId;
                      return (
                        <td key={r.fornecedorId} className={cn("px-3 py-2 text-right", marcado && editavel && "bg-flow-50")}>
                          {!tem ? (
                            <span className="text-sm text-mist-500">não cotou</span>
                          ) : (
                            <label className={cn("flex min-h-11 items-center justify-end gap-3", editavel && "cursor-pointer")}>
                              <span className="numeros">
                                <span className={cn("block font-semibold", menor ? "text-flow-700" : "text-deep-950")}>
                                  {formatarMoeda(preco)}
                                  <span className="font-normal text-mist-600">/{item.unidade}</span>
                                </span>
                                <span className="block text-xs text-mist-600">
                                  {menor ? "menor preço · " : ""}
                                  {formatarMoeda(preco * item.quantidade)}
                                </span>
                              </span>
                              {editavel && (
                                <input
                                  type="radio"
                                  name={`escolha_${item.id}`}
                                  value={r.fornecedorId}
                                  checked={marcado}
                                  onChange={() => setEscolha((e) => ({ ...e, [item.id]: r.fornecedorId }))}
                                  className="size-5 shrink-0 accent-flow-600"
                                  aria-label={`Comprar ${item.produto} de ${r.nome}`}
                                />
                              )}
                            </label>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="border-t-2 border-mist-200 text-sm">
              {[
                { rotulo: "Subtotal (itens cotados)", valor: (r: RespostaComparativo) => formatarMoeda(subtotal(r)) },
                { rotulo: "Frete", valor: (r: RespostaComparativo) => formatarMoeda(r.frete) },
                { rotulo: "Prazo de entrega", valor: (r: RespostaComparativo) => (r.prazo !== null ? `${r.prazo} ${r.prazo === 1 ? "dia" : "dias"}` : "—") },
                { rotulo: "Pedido mínimo", valor: (r: RespostaComparativo) => (r.pedidoMinimo !== null ? formatarMoeda(r.pedidoMinimo) : "—") },
              ].map((linha) => (
                <tr key={linha.rotulo} className="border-b border-mist-200 last:border-0">
                  <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-2.5 text-left font-medium text-mist-600 sm:px-5">
                    {linha.rotulo}
                  </th>
                  {respostas.map((r) => (
                    <td key={r.fornecedorId} className="numeros px-3 py-2.5 text-right text-deep-950">
                      {linha.valor(r)}
                    </td>
                  ))}
                </tr>
              ))}
              {respostas.some((r) => r.observacao) && (
                <tr>
                  <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-2.5 text-left font-medium text-mist-600 sm:px-5">
                    Observação
                  </th>
                  {respostas.map((r) => (
                    <td key={r.fornecedorId} className="px-3 py-2.5 text-right text-deep-900">
                      {r.observacao ?? "—"}
                    </td>
                  ))}
                </tr>
              )}
            </tfoot>
          </table>
        </div>
        {editavel && (
          <p className="border-t border-mist-200 px-4 py-3 text-sm text-mist-600 sm:px-5">
            O menor preço de cada item já vem marcado. Toque em outro preço para trocar o fornecedor do item.
          </p>
        )}
      </Painel>

      {editavel && (
        <Painel titulo="Pedidos que serão gerados">
          <ul className="divide-y divide-mist-200">
            {resumo.linhas.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-5">
                <div>
                  <p className="font-semibold text-deep-950">{l.nome}</p>
                  {l.abaixoMinimo && l.minimo !== null && (
                    <p className="flex items-center gap-1.5 text-sm text-amber-700">
                      <TriangleAlert aria-hidden className="size-4" />
                      Abaixo do pedido mínimo de {formatarMoeda(l.minimo)}
                    </p>
                  )}
                </div>
                <p className="numeros text-right">
                  <span className="block font-semibold text-deep-950">{formatarMoeda(l.subtotal + l.frete)}</span>
                  <span className="block text-sm text-mist-600">frete {formatarMoeda(l.frete)}</span>
                </p>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-3 border-t border-mist-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="numeros text-[0.95rem] text-deep-900">
              Total <strong className="text-lg text-deep-950">{formatarMoeda(resumo.total)}</strong>
              {resumo.economia > 0 && (
                <span className="block text-sm text-verde-700">
                  {formatarMoeda(resumo.economia)} a menos que os maiores preços recebidos
                </span>
              )}
            </p>
            <BotaoEnviar disabled={resumo.linhas.length === 0} pendente="Gerando…">
              Gerar pedidos para aprovação
            </BotaoEnviar>
          </div>
          {!estado.ok && <MensagemErro className="mx-4 mb-4 sm:mx-5">{estado.erro}</MensagemErro>}
        </Painel>
      )}
    </form>
  );
}

/** Gera um novo link para um fornecedor (o anterior deixa de valer). */
export function RenovarLink({ cotacaoFornecedorId }: { cotacaoFornecedorId: string }) {
  const [estado, executar] = useActionState<Resultado<LinkFornecedor>, FormData>(renovarLink, { ok: true });
  if (estado.ok && estado.dados) {
    return (
      <ul className="mt-2 rounded-xl border border-mist-200">
        <LinhaLink link={estado.dados} />
      </ul>
    );
  }
  return (
    <form action={executar}>
      <input type="hidden" name="cotacao_fornecedor" value={cotacaoFornecedorId} />
      <BotaoEnviar variante="secundario" tamanho="pequeno" pendente="Gerando…">
        <RefreshCw aria-hidden />
        Gerar novo link
      </BotaoEnviar>
      {!estado.ok && <MensagemErro className="mt-2">{estado.erro}</MensagemErro>}
    </form>
  );
}
