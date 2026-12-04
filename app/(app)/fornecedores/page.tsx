import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Fornecedores" };

export default function PaginaFornecedores() {
  return <EmConstrucao titulo="Fornecedores" etapa={3} requisitos="RF06, RF07" />;
}
