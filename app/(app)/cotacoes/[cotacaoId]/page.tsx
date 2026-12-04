import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Comparativo de orçamentos" };

export default function PaginaCotacoesCotacaoId() {
  return <EmConstrucao titulo="Comparativo de orçamentos" etapa={5} requisitos="RF15" />;
}
