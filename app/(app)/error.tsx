"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErroArea({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-pink-50 text-pink-700">
        <TriangleAlert aria-hidden className="size-6" />
      </span>
      <h1 className="mt-4 font-display text-xl font-semibold text-deep-950">Não foi possível carregar esta tela</h1>
      <p className="mt-1.5 text-mist-600">Verifique a conexão e tente de novo. Nenhum dado foi perdido.</p>
      <Button className="mt-6" onClick={reset}>
        <RotateCcw aria-hidden />
        Tentar de novo
      </Button>
    </div>
  );
}
