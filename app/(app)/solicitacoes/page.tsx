import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Solicitações de reposição" };

export default function PaginaSolicitacoes() {
  return <EmConstrucao titulo="Solicitações de reposição" etapa={4} requisitos="RF16" />;
}
