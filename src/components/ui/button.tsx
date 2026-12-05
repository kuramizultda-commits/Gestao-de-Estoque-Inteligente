import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// RF02: todo alvo de toque tem pelo menos 44 px.
export const estiloBotao = cva(
  "inline-flex min-h-11 min-w-11 select-none items-center justify-center gap-2 rounded-xl px-4 text-[0.95rem] font-semibold whitespace-nowrap transition-[background-color,color,border-color,box-shadow,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:size-[1.15em] [&_svg]:shrink-0",
  {
    variants: {
      variante: {
        principal: "bg-flow-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14)] hover:bg-flow-700",
        escuro: "bg-deep-950 text-white hover:bg-deep-800",
        secundario: "border border-mist-300 bg-white text-deep-950 hover:border-mist-400 hover:bg-mist-50",
        fantasma: "text-deep-800 hover:bg-mist-100",
        perigo: "bg-pink-600 text-white hover:bg-pink-700",
        perigoSutil: "border border-pink-100 bg-white text-pink-700 hover:bg-pink-50",
      },
      tamanho: {
        padrao: "",
        pequeno: "px-3 text-sm",
        grande: "min-h-14 rounded-2xl px-6 text-base",
        icone: "px-0",
      },
    },
    defaultVariants: { variante: "principal", tamanho: "padrao" },
  },
);

type Variantes = VariantProps<typeof estiloBotao>;

export function Button({
  className,
  variante,
  tamanho,
  type = "button",
  ...props
}: ComponentProps<"button"> & Variantes) {
  return <button type={type} className={cn(estiloBotao({ variante, tamanho }), className)} {...props} />;
}

export function BotaoLink({
  className,
  variante,
  tamanho,
  ...props
}: ComponentProps<typeof Link> & Variantes) {
  return <Link className={cn(estiloBotao({ variante, tamanho }), className)} {...props} />;
}
