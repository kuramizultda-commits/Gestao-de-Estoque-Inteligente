import { ChartNoAxesColumn } from "lucide-react";
import { Selo } from "@/components/ui/selo";
import { formatarData, formatarMoeda } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ComparativoItem, Cotado } from "./comparativo";
import { variacao } from "./mensagem";

const percentual = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1, signDisplay: "always" });

/** "R$ 0,35 mais caro (+8,5%)": a cor reforça, o texto diz. Mais barato que o escolhido pede atenção. */
function Diferenca({ preco, escolhido }: { preco: number; escolhido: number }) {
  const v = variacao(preco, escolhido);
  if (v.sentido === "mesmo preço") return <span className="text-mist-600">mesmo preço do escolhido</span>;
  return (
    <span className={cn("font-medium", v.sentido === "mais barato" ? "text-amber-800" : "text-verde-700")}>
      {formatarMoeda(Math.abs(v.diferenca))} {v.sentido} que o escolhido
      {v.percentual !== null && <span className="numeros font-normal"> ({percentual.format(v.percentual)}%)</span>}
    </span>
  );
}

function Linha({ rotulo, preco, unidade, escolhido, marcado }: { rotulo: string; preco: number; unidade: string; escolhido: number; marcado?: boolean }) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5 py-1.5 sm:grid-cols-[minmax(0,1fr)_7rem_minmax(11rem,auto)]">
      <span className={cn("min-w-0 truncate", marcado ? "font-semibold text-deep-950" : "text-mist-800")}>{rotulo}</span>
      <span className="numeros text-right font-semibold text-deep-950">
        {formatarMoeda(preco)}
        <span className="font-normal text-mist-500">/{unidade}</span>
      </span>
      <span className="col-span-2 text-sm sm:col-span-1 sm:text-right">
        {marcado ? <span className="font-medium text-flow-700">escolhido</span> : <Diferenca preco={preco} escolhido={escolhido} />}
      </span>
    </li>
  );
}

function Grupo({ titulo, itens, unidade, escolhido }: { titulo: string; itens: Cotado[]; unidade: string; escolhido: number }) {
  if (itens.length === 0) return null;
  return (
    <div className="mt-2">
      <p className="text-xs font-semibold tracking-wide text-mist-500 uppercase">{titulo}</p>
      <ul className="divide-y divide-mist-100">
        {itens.map((c) => (
          <Linha
            key={`${c.fornecedor}-${c.quando}`}
            rotulo={titulo === "Nesta cotação" ? c.fornecedor : `${formatarData(c.quando)} · ${c.fornecedor}`}
            preco={c.preco}
            unidade={unidade}
            escolhido={escolhido}
            marcado={c.escolhido}
          />
        ))}
      </ul>
    </div>
  );
}

/** Abaixo do pedido a aprovar: o preço escolhido contra os outros fornecedores e contra o histórico. */
export function ComparativoPrecos({ itens }: { itens: ComparativoItem[] }) {
  const temDados = itens.some((i) => i.mesmaCotacao.length > 1 || i.anteriores.length > 0 || i.ultimoPago);
  return (
    <div className="border-t border-mist-200 px-4 py-3.5 sm:px-5">
      <p className="flex items-center gap-2 font-semibold text-deep-950">
        <ChartNoAxesColumn aria-hidden className="size-4 text-flow-600" />
        Comparativo de preços
      </p>
      {!temDados ? (
        <p className="mt-1 text-sm text-mist-600">
          Primeira cotação destes itens: ainda não há outros preços para comparar.
        </p>
      ) : (
        <div className="mt-2 space-y-3">
          {itens.map((i) => {
            const menor = Math.min(...i.mesmaCotacao.map((c) => c.preco), i.escolhido);
            const outros = i.mesmaCotacao.length > 1;
            return (
              <section key={i.produtoId} className="rounded-xl border border-mist-200 px-3 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-deep-950">{i.nome}</h3>
                  {outros &&
                    (menor < i.escolhido ? (
                      <Selo tom="alerta">Há preço menor nesta cotação</Selo>
                    ) : (
                      <Selo tom="sucesso">Menor preço da cotação</Selo>
                    ))}
                </div>
                {outros ? (
                  <Grupo titulo="Nesta cotação" itens={i.mesmaCotacao} unidade={i.unidade} escolhido={i.escolhido} />
                ) : (
                  <p className="mt-1 text-sm text-mist-600">Só um fornecedor cotou este item nesta cotação.</p>
                )}
                <Grupo titulo="Cotações anteriores" itens={i.anteriores} unidade={i.unidade} escolhido={i.escolhido} />
                {i.ultimoPago && (
                  <p className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 border-t border-mist-100 pt-2 text-sm">
                    <span className="text-mist-700">
                      Último preço pago: <span className="numeros font-semibold text-deep-950">{formatarMoeda(i.ultimoPago.preco)}</span> em{" "}
                      {formatarData(i.ultimoPago.quando)} ({i.ultimoPago.fornecedor})
                    </span>
                    <Diferenca preco={i.ultimoPago.preco} escolhido={i.escolhido} />
                  </p>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
