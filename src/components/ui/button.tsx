import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// RF02: todo alvo de toque tem pelo menos 44 px.
const estilos = cva(
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-4 text-base font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variante: {
        principal: "bg-neutral-900 text-white hover:bg-neutral-800",
        secundario: "border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-100",
        perigo: "bg-red-700 text-white hover:bg-red-800",
      },
    },
    defaultVariants: { variante: "principal" },
  },
);

export function Button({
  className,
  variante,
  type = "button",
  ...props
}: ComponentProps<"button"> & VariantProps<typeof estilos>) {
  return <button type={type} className={cn(estilos({ variante }), className)} {...props} />;
}
