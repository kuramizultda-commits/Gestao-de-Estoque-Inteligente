import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Marca provisória do EstoqueGestor: uma gota (Mizu) com o nível do reservatório (Kura)
 * e a linha do mínimo. Substituir quando o logo definitivo existir.
 */
export function SimboloMarca({ className, titulo }: { className?: string; titulo?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn("size-8 shrink-0", className)}
      role={titulo ? "img" : undefined}
      aria-hidden={titulo ? undefined : true}
      aria-label={titulo}
    >
      <defs>
        <clipPath id={`gota-${id}`}>
          <path d="M24 3.5C24 3.5 9.5 19.6 9.5 30.2a14.5 14.5 0 0 0 29 0C38.5 19.6 24 3.5 24 3.5Z" />
        </clipPath>
        <linearGradient id={`agua-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4da9f2" />
          <stop offset="0.55" stopColor="#2f7ce9" />
          <stop offset="1" stopColor="#1d52c5" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#gota-${id})`}>
        <rect width="48" height="48" fill="#111a40" />
        <path
          d="M0 27.5c4 0 6-1.6 10-1.6s6 1.6 10 1.6 6-1.6 10-1.6 6 1.6 10 1.6 6-1.6 8-1.6V48H0Z"
          fill={`url(#agua-${id})`}
        />
        <path d="M14 36.5h20" stroke="#f8f8f5" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
      </g>
    </svg>
  );
}

export function Marca({
  tom = "claro",
  className,
  compacta = false,
}: {
  tom?: "claro" | "escuro";
  className?: string;
  compacta?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <SimboloMarca titulo="EstoqueGestor" />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[1.05rem] font-semibold tracking-tight",
            tom === "claro" ? "text-white" : "text-deep-950",
          )}
        >
          EstoqueGestor
        </span>
        {!compacta && (
          <span className={cn("mt-1 text-[0.7rem]", tom === "claro" ? "text-flow-200/70" : "text-mist-500")}>
            by KuraMizu
          </span>
        )}
      </span>
    </span>
  );
}
