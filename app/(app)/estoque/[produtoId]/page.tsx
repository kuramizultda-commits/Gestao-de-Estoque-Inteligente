import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Produto" };

export default function PaginaEstoqueProdutoId() {
  return <EmConstrucao titulo="Produto" etapa={3} requisitos="RF08" />;
}
