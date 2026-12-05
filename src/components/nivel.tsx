import { TriangleAlert } from "lucide-react";
import { formatarQuantidade } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Régua do reservatório: o "líquido" é o saldo; a marca vertical é o mínimo.
 * A escala vai até o dobro do mínimo (ou o saldo, se maior), assim o mínimo
 * fica sempre no meio ou à esquerda e a leitura é comparável entre itens.
 */
export function escalaNivel(atual: number, minimo: number) {
  const topo = Math.max(minimo * 2, atual, 1);
  return {
    preenchido: Math.max(0, Math.min(1, atual / topo)),
    marca: Math.max(0, Math.min(1, minimo / topo)),
  };
}

export type SituacaoNivel = "ok" | "baixo" | "zerado";

export function situacaoNivel(atual: number, minimo: number): SituacaoNivel {
  if (atual <= 0) return "zerado";
  return atual <= minimo ? "baixo" : "ok";
}

export function BarraNivel({
  atual,
  minimo,
  unidade,
  previsto,
  tamanho = "padrao",
  className,
}: {
  atual: number;
  minimo: number;
  unidade: string;
  /** Saldo depois do lançamento em edição: mostrado por cima do atual. */
  previsto?: number | null;
  tamanho?: "padrao" | "grande";
  className?: string;
}) {
  const valor = previsto ?? atual;
  const topo = Math.max(minimo * 2, atual, valor, 1);
  const preenchido = Math.max(0, Math.min(1, valor / topo));
  const anterior = Math.max(0, Math.min(1, atual / topo));
  const marca = Math.max(0, Math.min(1, minimo / topo));
  const baixo = valor <= minimo;
  const temPrevisto = previsto !== undefined && previsto !== null && previsto !== atual;

  return (
    <div
      role="meter"
      aria-label={`Nível: ${formatarQuantidade(valor, unidade)}, mínimo ${formatarQuantidade(minimo, unidade)}`}
      aria-valuemin={0}
      aria-valuemax={topo}
      aria-valuenow={valor}
      className={cn(
        "relative w-full overflow-hidden rounded-full bg-mist-200/80",
        tamanho === "grande" ? "h-4" : "h-2.5",
        className,
      )}
    >
      {temPrevisto && (
        <div
          className="nivel-transicao absolute inset-y-0 left-0 rounded-full bg-mist-300"
          style={{ width: `${anterior * 100}%` }}
        />
      )}
      <div
        className={cn("nivel-transicao absolute inset-y-0 left-0 rounded-full", baixo ? "bg-amber-500" : "bg-flow-500")}
        style={{ width: `${preenchido * 100}%` }}
      />
      {minimo > 0 && (
        <div
          aria-hidden
          className="absolute -inset-y-px w-0.5 -translate-x-1/2 rounded-full bg-deep-950/70"
          style={{ left: `${marca * 100}%` }}
        />
      )}
    </div>
  );
}

/** Rótulo textual que acompanha a cor (identidade nunca só por cor). */
export function SituacaoTexto({ atual, minimo }: { atual: number; minimo: number }) {
  const s = situacaoNivel(atual, minimo);
  if (s === "ok") return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
      <TriangleAlert aria-hidden className="size-3.5" />
      {s === "zerado" ? "Sem estoque" : "Abaixo do mínimo"}
    </span>
  );
}
