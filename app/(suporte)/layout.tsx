import { LogOut } from "lucide-react";
import { Marca } from "@/components/marca";
import { sair } from "@/features/auth/acoes";

// Área dos desenvolvedores da KuraMizu (implantação e manutenção).
export default function LayoutSuporte({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="bg-deep-950 text-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <span className="flex items-center gap-3">
            <Marca compacta />
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-flow-100">Suporte</span>
          </span>
          <form action={sair}>
            <button type="submit" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-flow-100 hover:bg-white/10">
              <LogOut aria-hidden className="size-4" />
              Sair
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
