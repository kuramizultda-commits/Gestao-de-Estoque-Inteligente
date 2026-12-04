import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Restaurar demonstração" };

export default function PaginaDemo() {
  return <EmConstrucao titulo="Restaurar demonstração" etapa={7} requisitos="RF25" />;
}
