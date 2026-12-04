import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function PaginaRecuperarSenha() {
  return <EmConstrucao titulo="Recuperar senha" etapa={2} requisitos="RF20" />;
}
