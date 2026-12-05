"use client";

import { CircleCheck } from "lucide-react";
import { useState } from "react";
import { BotaoEnviar, MensagemErro, ProvedorEnvio, useEnvio } from "@/components/formulario";
import { Campo, Input, Textarea } from "@/components/ui/campo";
import { formatarMoeda, formatarQuantidade } from "@/lib/format";
import { lerDecimal } from "@/lib/format/numero";
import { cn } from "@/lib/utils";
import { responderCotacao } from "./acoes-publicas";

type Item = { id: string; produto: string; unidade: string; quantidade: number };

export function FormResposta({
  token,
  itens,
  estabelecimento,
}: {
  token: string;
  itens: Item[];
  estabelecimento: string;
}) {
  const { estado, pendente, aoEnviar } = useEnvio(responderCotacao.bind(null, token));
  const [precos, setPrecos] = useState<Record<string, string>>({});
  const [semItem, setSemItem] = useState<Record<string, boolean>>({});
  const [frete, setFrete] = useState("");

  if (estado.ok && estado.mensagem) {
    return (
      <div className="rounded-2xl border border-mist-200 bg-white px-5 py-10 text-center shadow-macia">
        <CircleCheck aria-hidden className="mx-auto size-12 text-verde-600" />
        <h2 className="mt-3 font-display text-xl font-semibold text-deep-950">Orçamento enviado</h2>
        <p className="mx-auto mt-1.5 max-w-xs text-mist-600">
          {estabelecimento} recebeu seus preços e entra em contato se aprovar a compra.
        </p>
      </div>
    );
  }

  const subtotal = itens.reduce((s, i) => {
    if (semItem[i.id]) return s;
    const p = lerDecimal(precos[i.id] ?? "");
    return s + (p ?? 0) * i.quantidade;
  }, 0);
  const total = subtotal + (lerDecimal(frete) ?? 0);

  return (
    <form onSubmit={aoEnviar} className="space-y-4">
      <ProvedorEnvio pendente={pendente}>
        <ul className="divide-y divide-mist-200 rounded-2xl border border-mist-200 bg-white shadow-macia">
          {itens.map((i) => {
            const desativado = Boolean(semItem[i.id]);
            return (
              <li key={i.id} className="px-4 py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-semibold text-deep-950">{i.produto}</p>
                  <p className="numeros shrink-0 text-sm text-mist-600">
                    {formatarQuantidade(i.quantidade, i.unidade)}
                  </p>
                </div>
                <div className="mt-2.5 flex items-center gap-3">
                  <label className="relative flex-1">
                    <span className="sr-only">
                      Preço por {i.unidade} de {i.produto}
                    </span>
                    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mist-500">
                      R$
                    </span>
                    <Input
                      name={`preco_${i.id}`}
                      inputMode="decimal"
                      placeholder="0,00"
                      disabled={desativado}
                      value={desativado ? "" : (precos[i.id] ?? "")}
                      onChange={(e) => setPrecos((p) => ({ ...p, [i.id]: e.target.value }))}
                      className="pl-10 text-lg"
                      required={!desativado}
                    />
                    <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-mist-500">
                      /{i.unidade}
                    </span>
                  </label>
                  <label
                    className={cn(
                      "flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-2 text-sm",
                      desativado ? "text-deep-950" : "text-mist-600",
                    )}
                  >
                    <input
                      type="checkbox"
                      name={`nao_tem_${i.id}`}
                      checked={desativado}
                      onChange={(e) => setSemItem((s) => ({ ...s, [i.id]: e.target.checked }))}
                      className="size-5 accent-flow-600"
                    />
                    Não tenho
                  </label>
                </div>
                {desativado && <input type="hidden" name={`preco_${i.id}`} value="" />}
              </li>
            );
          })}
        </ul>

        <div className="space-y-4 rounded-2xl border border-mist-200 bg-white p-4 shadow-macia">
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Frete (R$)" htmlFor="frete" dica="0 se for grátis">
              <Input
                id="frete"
                name="frete"
                inputMode="decimal"
                value={frete}
                onChange={(e) => setFrete(e.target.value)}
                placeholder="0,00"
              />
            </Campo>
            <Campo rotulo="Entrega (dias)" htmlFor="prazo" opcional>
              <Input id="prazo" name="prazo" inputMode="numeric" placeholder="2" />
            </Campo>
          </div>
          <Campo rotulo="Pedido mínimo (R$)" htmlFor="pedido_minimo" opcional>
            <Input id="pedido_minimo" name="pedido_minimo" inputMode="decimal" />
          </Campo>
          <Campo rotulo="Observação" htmlFor="observacao" opcional>
            <Textarea
              id="observacao"
              name="observacao"
              rows={2}
              placeholder="Ex.: entrega pela manhã, pagamento em 28 dias"
            />
          </Campo>
        </div>

        <div className="sticky bottom-0 -mx-4 border-t border-mist-200 bg-mist-50/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur">
          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-sm text-mist-600">Total com frete</span>
            <span className="numeros text-xl font-semibold text-deep-950">{formatarMoeda(total)}</span>
          </div>
          {!estado.ok && <MensagemErro className="mb-2">{estado.erro}</MensagemErro>}
          <BotaoEnviar tamanho="grande" className="w-full" pendente="Enviando…">
            Enviar orçamento
          </BotaoEnviar>
        </div>
      </ProvedorEnvio>
    </form>
  );
}
