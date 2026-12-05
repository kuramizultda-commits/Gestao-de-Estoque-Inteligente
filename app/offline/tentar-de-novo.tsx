"use client";

import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function TentarDeNovo() {
  return (
    <Button className="mt-6" onClick={() => window.location.reload()}>
      <RotateCw aria-hidden />
      Tentar de novo
    </Button>
  );
}
