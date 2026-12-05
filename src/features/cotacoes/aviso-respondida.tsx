"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

const CHAVE = "zaiko:ultima-resposta-vista";

/**
 * Sobe um aviso quando chega resposta nova de fornecedor: a cotação está pronta para virar pedido.
 * Aparece uma vez por resposta (guardado no aparelho); o selo em Alertas e Cotações continua até gerar o pedido.
 */
export function AvisoCotacaoRespondida({
  cotacaoId,
  respondidoEm,
  fornecedores,
  pendentes,
}: {
  cotacaoId: string;
  respondidoEm: string;
  fornecedores: string[];
  pendentes: number;
}) {
  const caminho = usePathname();
  const router = useRouter();

  useEffect(() => {
    let vista: string | null = null;
    try {
      vista = localStorage.getItem(CHAVE);
    } catch {
      return;
    }
    if (vista && vista >= respondidoEm) return;
    try {
      localStorage.setItem(CHAVE, respondidoEm);
    } catch {
      /* sem armazenamento: o aviso pode repetir, sem prejuízo */
    }
    if (caminho === `/cotacoes/${cotacaoId}`) return;

    const quem = fornecedores.length === 1 ? fornecedores[0] : `${fornecedores.length} fornecedores`;
    toast.info("Cotação respondida", {
      description:
        `${quem} ${fornecedores.length === 1 ? "respondeu" : "responderam"}. Compare os preços e gere o pedido.` +
        (pendentes > 1 ? ` Há ${pendentes} cotações esperando pedido.` : ""),
      duration: 12000,
      action: { label: "Comparar", onClick: () => router.push(`/cotacoes/${cotacaoId}`) },
    });
  }, [cotacaoId, respondidoEm, fornecedores, pendentes, caminho, router]);

  return null;
}
