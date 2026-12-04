import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Pedidos" };

export default function PaginaPedidos() {
  return <EmConstrucao titulo="Pedidos" etapa={5} requisitos="RF16, RF10" />;
}
