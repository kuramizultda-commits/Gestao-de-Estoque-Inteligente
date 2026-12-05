import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { BarraNivel, SituacaoTexto } from "@/components/nivel";
import { formatarMoeda, formatarQuantidade } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProdutoEstoque } from "./dados";

/** Linha de nível: nome, régua com a marca do mínimo e números alinhados. */
export function LinhaProduto({
  produto,
  mostrarValor = false,
  href,
  lateral,
  className,
}: {
  produto: ProdutoEstoque;
  mostrarValor?: boolean;
  href?: string;
  lateral?: ReactNode;
  className?: string;
}) {
  const conteudo = (
    <>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate font-semibold text-deep-950">{produto.nome}</p>
          <p className="numeros shrink-0 text-[0.95rem] font-semibold text-deep-950">
            {formatarQuantidade(produto.atual, produto.unidade)}
          </p>
        </div>
        <BarraNivel className="mt-2" atual={produto.atual} minimo={produto.minimo} unidade={produto.unidade} />
        <div className="mt-1.5 flex items-center justify-between gap-3 text-sm text-mist-600">
          <span className="flex min-w-0 items-center gap-2">
            <SituacaoTexto atual={produto.atual} minimo={produto.minimo} />
            {(produto.categoria || produto.local) && (
              <span className="truncate">{[produto.categoria, produto.local].filter(Boolean).join(" · ")}</span>
            )}
          </span>
          <span className="numeros shrink-0">
            mín. {formatarQuantidade(produto.minimo, produto.unidade)}
            {mostrarValor && produto.custo !== null && (
              <span className="hidden sm:inline"> · {formatarMoeda(produto.atual * produto.custo)}</span>
            )}
          </span>
        </div>
      </div>
      {lateral}
      {href && <ChevronRight aria-hidden className="size-5 shrink-0 text-mist-400" />}
    </>
  );

  const classes = cn("flex items-center gap-3 px-4 py-3.5 sm:px-5", className);
  return href ? (
    <Link href={href} className={cn(classes, "transition-colors hover:bg-mist-50")}>
      {conteudo}
    </Link>
  ) : (
    <div className={classes}>{conteudo}</div>
  );
}
