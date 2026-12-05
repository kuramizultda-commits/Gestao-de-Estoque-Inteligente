import { ChevronDown } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const base =
  "block w-full min-h-11 rounded-xl border border-mist-300 bg-white px-3.5 text-base text-deep-950 placeholder:text-mist-400 transition-[border-color,box-shadow] duration-150 hover:border-mist-400 focus:border-flow-500 focus:outline-none focus:ring-4 focus:ring-flow-500/15 disabled:bg-mist-100 disabled:text-mist-500 aria-[invalid=true]:border-pink-600";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(base, "numeros", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(base, "min-h-24 py-2.5", className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <span className="relative block">
      <select className={cn(base, "appearance-none pr-10", className)} {...props}>
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-mist-500" />
    </span>
  );
}

export function Rotulo({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("block text-sm font-semibold text-deep-900", className)} {...props} />;
}

/** Rótulo, controle, dica e erro alinhados. */
export function Campo({
  rotulo,
  htmlFor,
  dica,
  erro,
  opcional,
  className,
  children,
}: {
  rotulo: string;
  htmlFor?: string;
  dica?: ReactNode;
  erro?: string;
  opcional?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Rotulo htmlFor={htmlFor}>
        {rotulo}
        {opcional && <span className="ml-1.5 font-normal text-mist-500">opcional</span>}
      </Rotulo>
      {children}
      {erro ? (
        <p className="text-sm text-pink-700">{erro}</p>
      ) : dica ? (
        <p className="text-sm text-mist-600">{dica}</p>
      ) : null}
    </div>
  );
}

/** Caixa de seleção com área de toque de 44 px. */
export function Opcao({
  rotulo,
  descricao,
  className,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { rotulo: ReactNode; descricao?: ReactNode; type?: "checkbox" | "radio" }) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-mist-100 has-[:checked]:bg-flow-50",
        className,
      )}
    >
      <input type="checkbox" className="size-5 shrink-0 accent-flow-600" {...props} />
      <span className="min-w-0 flex-1">
        <span className="block text-[0.95rem] text-deep-950">{rotulo}</span>
        {descricao && <span className="block text-sm text-mist-600">{descricao}</span>}
      </span>
    </label>
  );
}
