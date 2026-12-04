import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Redefinir senha" };

export default function PaginaRedefinirSenha() {
  return <EmConstrucao titulo="Redefinir senha" etapa={2} requisitos="RF20" />;
}
