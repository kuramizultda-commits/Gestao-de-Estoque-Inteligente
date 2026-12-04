import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Usuários" };

export default function PaginaUsuarios() {
  return <EmConstrucao titulo="Usuários" etapa={6} requisitos="RF23" />;
}
