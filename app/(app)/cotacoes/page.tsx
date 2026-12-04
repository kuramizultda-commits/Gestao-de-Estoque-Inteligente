import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Cotações" };

export default function PaginaCotacoes() {
  return <EmConstrucao titulo="Cotações" etapa={5} requisitos="RF12, RF13" />;
}
