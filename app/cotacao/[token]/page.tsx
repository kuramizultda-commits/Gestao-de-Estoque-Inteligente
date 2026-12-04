import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Responder cotação" };

export default function PaginaCotacaoToken() {
  return <EmConstrucao titulo="Responder cotação" etapa={5} requisitos="RF14" />;
}
