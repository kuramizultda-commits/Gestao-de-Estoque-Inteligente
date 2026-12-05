import { CircleCheck, Clock, Link2Off, Lock } from "lucide-react";
import type { Metadata } from "next";
import { SimboloMarca } from "@/components/marca";
import { FormResposta } from "@/features/cotacoes/form-resposta";
import { hashToken } from "@/features/cotacoes/token";
import { formatarData } from "@/lib/format";
import { criarClienteAdmin } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Cotação", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Publica = {
  situacao: "invalido" | "respondido" | "encerrada" | "expirado" | "aberto";
  estabelecimento?: string;
  fornecedor?: string;
  expira_em?: string;
  respondido_em?: string;
  itens?: { id: string; produto: string; unidade: string; quantidade: number }[];
};

const mensagens = {
  invalido: { icone: Link2Off, titulo: "Link inválido", texto: "Confira se o endereço foi copiado inteiro ou peça um novo link ao estabelecimento." },
  respondido: { icone: CircleCheck, titulo: "Orçamento já enviado", texto: "Recebemos seus preços. Obrigado." },
  encerrada: { icone: Lock, titulo: "Cotação encerrada", texto: "O estabelecimento já concluiu esta cotação." },
  expirado: { icone: Clock, titulo: "Link vencido", texto: "O prazo de 7 dias terminou. Peça um novo link ao estabelecimento." },
} as const;

/** RF14/RNF07: página pública do fornecedor. Só o servidor consulta, com o hash do token. */
export default async function PaginaCotacaoPublica({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let dados: Publica = { situacao: "invalido" };
  if (/^[A-Za-z0-9_-]{20,100}$/.test(token)) {
    const { data } = await criarClienteAdmin().rpc("obter_cotacao_publica", { p_token_hash: hashToken(token) });
    if (data) dados = data as unknown as Publica;
  }

  return (
    <div className="min-h-dvh">
      <header className="bg-deep-950 px-4 pt-5 pb-14 text-white">
        <div className="mx-auto max-w-lg">
          <p className="text-sm text-flow-200/80">Pedido de orçamento</p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight">{dados.estabelecimento ?? "EstoqueGestor"}</h1>
          {dados.situacao === "aberto" && (
            <p className="mt-1.5 text-[0.95rem] text-flow-100/80">
              Para {dados.fornecedor}. Informe seus preços até {dados.expira_em ? formatarData(dados.expira_em) : "o prazo"}. Outros
              fornecedores não veem seus valores.
            </p>
          )}
        </div>
      </header>
      <main className="mx-auto -mt-8 max-w-lg px-4 pb-10">
        {dados.situacao === "aberto" && dados.itens ? (
          <FormResposta token={token} itens={dados.itens.map((i) => ({ ...i, quantidade: Number(i.quantidade) }))} estabelecimento={dados.estabelecimento ?? ""} />
        ) : (
          (() => {
            const m = mensagens[dados.situacao as keyof typeof mensagens] ?? mensagens.invalido;
            const Icone = m.icone;
            return (
              <div className="rounded-2xl border border-mist-200 bg-white px-5 py-10 text-center shadow-macia">
                <Icone aria-hidden className="mx-auto size-11 text-flow-600" />
                <h2 className="mt-3 font-display text-xl font-semibold text-deep-950">{m.titulo}</h2>
                <p className="mx-auto mt-1.5 max-w-xs text-mist-600">{m.texto}</p>
              </div>
            );
          })()
        )}
        <footer className="mt-10 flex items-center justify-center gap-2 text-sm text-mist-500">
          <SimboloMarca className="size-5" />
          Enviado pelo EstoqueGestor by KuraMizu
        </footer>
      </main>
    </div>
  );
}
