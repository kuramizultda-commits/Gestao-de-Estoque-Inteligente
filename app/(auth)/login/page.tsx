import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Entrar" };

export default function PaginaLogin() {
  return <EmConstrucao titulo="Entrar" etapa={2} requisitos="RF20" />;
}
