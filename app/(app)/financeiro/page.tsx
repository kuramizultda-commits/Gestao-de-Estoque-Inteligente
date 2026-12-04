import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Painel financeiro" };

export default function PaginaFinanceiro() {
  return <EmConstrucao titulo="Painel financeiro" etapa={6} requisitos="RF17, RF18, RF19" />;
}
