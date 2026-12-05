import { Mail, MessageCircle, Plus, ReceiptText, Link2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CabecalhoPagina, EstadoVazio, Painel } from "@/components/pagina";
import { BotaoLink } from "@/components/ui/button";
import { Selo } from "@/components/ui/selo";
import { exigirGestor } from "@/lib/contexto";
import { formatarMoeda } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Fornecedores" };

const canal = {
  whatsapp: { rotulo: "WhatsApp", icone: MessageCircle },
  email: { rotulo: "E-mail", icone: Mail },
  link: { rotulo: "Link", icone: Link2 },
} as const;

export default async function PaginaFornecedores({ searchParams }: { searchParams: Promise<{ criado?: string; salvo?: string }> }) {
  const { criado, salvo } = await searchParams;
  const ctx = await exigirGestor();
  const { data } = await ctx.supabase
    .from("fornecedor")
    .select("id, nome, contato_nome, email, whatsapp, canal_preferido, prazo_entrega_dias, pedido_minimo, ativo, produto_fornecedor(produto_id)")
    .eq("estabelecimento_id", ctx.estabelecimento.id)
    .order("ativo", { ascending: false })
    .order("nome");
  const fornecedores = data ?? [];

  return (
    <>
      <CabecalhoPagina
        titulo="Fornecedores"
        descricao="Contatos usados nas cotações. Cada fornecedor responde por link, sem criar conta."
        acoes={
          <BotaoLink href="/fornecedores/novo">
            <Plus aria-hidden />
            Novo fornecedor
          </BotaoLink>
        }
      />
      {(criado || salvo) && (
        <p role="status" className="mb-4 rounded-xl bg-verde-50 px-4 py-3 text-[0.95rem] text-verde-700">
          {criado ? "Fornecedor cadastrado." : "Alterações salvas."}
        </p>
      )}
      <Painel>
        {fornecedores.length === 0 ? (
          <EstadoVazio icone={ReceiptText} titulo="Nenhum fornecedor cadastrado" acao={<BotaoLink href="/fornecedores/novo">Cadastrar fornecedor</BotaoLink>}>
            Cadastre quem vende para você com WhatsApp ou e-mail. Assim a cotação sai em poucos toques.
          </EstadoVazio>
        ) : (
          <ul className="divide-y divide-mist-200">
            {fornecedores.map((f) => {
              const c = canal[f.canal_preferido];
              const Icone = c.icone;
              return (
                <li key={f.id}>
                  <Link href={`/fornecedores/${f.id}`} className={cn("flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-mist-50 sm:px-5", !f.ativo && "opacity-60")}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-flow-50 text-flow-700">
                      <Icone aria-hidden className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-semibold text-deep-950">{f.nome}</span>
                        {!f.ativo && <Selo>Inativo</Selo>}
                      </span>
                      <span className="block truncate text-sm text-mist-600">
                        {[f.contato_nome, f.whatsapp, f.email].filter(Boolean).join(" · ") || "Sem contato informado"}
                      </span>
                    </span>
                    <span className="hidden shrink-0 text-right text-sm text-mist-600 sm:block">
                      <span className="block">
                        {f.produto_fornecedor.length} {f.produto_fornecedor.length === 1 ? "produto" : "produtos"} · {c.rotulo}
                      </span>
                      <span className="numeros block">
                        {f.prazo_entrega_dias !== null ? `${f.prazo_entrega_dias} dias` : "prazo —"}
                        {f.pedido_minimo !== null && ` · mín. ${formatarMoeda(Number(f.pedido_minimo))}`}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Painel>
    </>
  );
}
