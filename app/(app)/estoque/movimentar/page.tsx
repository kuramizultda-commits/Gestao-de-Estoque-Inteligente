import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Nova movimentação" };

export default function PaginaEstoqueMovimentar() {
  return <EmConstrucao titulo="Nova movimentação" etapa={3} requisitos="RF03, RF08" />;
}
