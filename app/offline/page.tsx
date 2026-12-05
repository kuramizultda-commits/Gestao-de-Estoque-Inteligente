import { WifiOff } from "lucide-react";
import type { Metadata } from "next";
import { Marca } from "@/components/marca";
import { TentarDeNovo } from "./tentar-de-novo";

export const metadata: Metadata = { title: "Sem conexão" };
export const dynamic = "force-static";

export default function PaginaOffline() {
  return (
    <main className="grid min-h-dvh place-items-center bg-mist-50 px-6">
      <div className="max-w-sm text-center">
        <span className="inline-flex rounded-2xl bg-deep-950 px-4 py-3">
          <Marca />
        </span>
        <WifiOff aria-hidden className="mx-auto mt-8 size-10 text-mist-500" />
        <h1 className="mt-4 font-display text-2xl font-semibold text-deep-950">Sem conexão</h1>
        <p className="mt-1.5 text-mist-600">
          O EstoqueGestor precisa de internet para mostrar e salvar o estoque. Assim que o sinal voltar, tente de novo.
        </p>
        <TentarDeNovo />
      </div>
    </main>
  );
}
