import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Início" };

export default function PaginaInicio() {
  return <EmConstrucao titulo="Início" etapa={4} requisitos="RF11, RF17" />;
}
