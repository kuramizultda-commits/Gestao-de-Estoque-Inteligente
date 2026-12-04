import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Histórico" };

export default function PaginaHistorico() {
  return <EmConstrucao titulo="Histórico" etapa={3} requisitos="RF09, RF10" />;
}
