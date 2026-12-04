import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Suporte: estabelecimentos" };

export default function PaginaSuporte() {
  return <EmConstrucao titulo="Suporte: estabelecimentos" etapa={2} requisitos="acesso de manutenção" />;
}
