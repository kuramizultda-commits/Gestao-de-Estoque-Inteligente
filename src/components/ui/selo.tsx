import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const estilos = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap [&_svg]:size-3.5",
  {
    variants: {
      tom: {
        neutro: "bg-mist-100 text-mist-700",
        info: "bg-flow-50 text-flow-700",
        alerta: "bg-amber-100 text-amber-800",
        sucesso: "bg-verde-50 text-verde-700",
        erro: "bg-pink-50 text-pink-700",
        escuro: "bg-deep-900 text-flow-100",
      },
    },
    defaultVariants: { tom: "neutro" },
  },
);

export function Selo({ className, tom, ...props }: ComponentProps<"span"> & VariantProps<typeof estilos>) {
  return <span className={cn(estilos({ tom }), className)} {...props} />;
}
