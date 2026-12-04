import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Produtos" };

export default function PaginaProdutos() {
  return <EmConstrucao titulo="Produtos" etapa={3} requisitos="RF05, RF07" />;
}
