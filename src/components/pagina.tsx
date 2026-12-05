import { ArrowLeft, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function CabecalhoPagina({
  titulo,
  descricao,
  acoes,
  voltar,
}: {
  titulo: string;
  descricao?: ReactNode;
  acoes?: ReactNode;
  voltar?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {voltar && <div className="mb-2">{voltar}</div>}
        <h1 className="font-display text-[1.65rem] leading-tight font-semibold tracking-tight text-deep-950 sm:text-3xl">
          {titulo}
        </h1>
        {descricao && <p className="mt-1.5 max-w-2xl text-[0.95rem] text-mist-600">{descricao}</p>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </header>
  );
}

/** Superfície branca. Uma camada só: o conteúdo de dentro usa divisórias, não outros cartões. */
export function Painel({
  className,
  titulo,
  acao,
  children,
  as: Tag = "section",
}: {
  className?: string;
  titulo?: ReactNode;
  acao?: ReactNode;
  children: ReactNode;
  as?: "section" | "div" | "aside";
}) {
  return (
    <Tag className={cn("rounded-2xl border border-mist-200 bg-white shadow-macia", className)}>
      {(titulo || acao) && (
        <div className="flex min-h-14 items-center justify-between gap-3 border-b border-mist-200 px-4 py-2 sm:px-5">
          {titulo && <h2 className="text-[0.95rem] font-semibold text-deep-950">{titulo}</h2>}
          {acao}
        </div>
      )}
      {children}
    </Tag>
  );
}

export function EstadoVazio({
  icone: Icone,
  titulo,
  children,
  acao,
  className,
}: {
  icone: LucideIcon;
  titulo: string;
  children?: ReactNode;
  acao?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-12 text-center", className)}>
      <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-flow-50 text-flow-600">
        <Icone aria-hidden className="size-6" />
      </span>
      <p className="font-semibold text-deep-950">{titulo}</p>
      {children && <p className="mt-1 max-w-sm text-[0.95rem] text-mist-600">{children}</p>}
      {acao && <div className="mt-5">{acao}</div>}
    </div>
  );
}

/** Linha "rótulo: valor" usada nas faixas de resumo e detalhes. */
export function Dado({ rotulo, valor, detalhe, className }: { rotulo: string; valor: ReactNode; detalhe?: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-sm text-mist-600">{rotulo}</dt>
      <dd className="numeros mt-0.5 text-xl font-semibold tracking-tight text-deep-950">{valor}</dd>
      {detalhe && <dd className="mt-0.5 text-sm text-mist-600">{detalhe}</dd>}
    </div>
  );
}

export function LinkVoltar({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-mist-700 hover:text-deep-950"
    >
      <ArrowLeft aria-hidden className="size-4" />
      {children}
    </Link>
  );
}
