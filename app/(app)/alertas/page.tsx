import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Alertas" };

export default function PaginaAlertas() {
  return <EmConstrucao titulo="Alertas" etapa={4} requisitos="RF11" />;
}
