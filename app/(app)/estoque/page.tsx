import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Estoque" };

export default function PaginaEstoque() {
  return <EmConstrucao titulo="Estoque" etapa={3} requisitos="RF03, RF08" />;
}
