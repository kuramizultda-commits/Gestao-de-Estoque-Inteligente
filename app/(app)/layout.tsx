import { LifeBuoy } from "lucide-react";
import Link from "next/link";
import { SimboloMarca } from "@/components/marca";
import { Selo } from "@/components/ui/selo";
import { AvisoCotacaoRespondida } from "@/features/cotacoes/aviso-respondida";
import { cotacoesRespondidas } from "@/features/cotacoes/respondidas";
import { BarraInferior, BarraLateral } from "@/features/shell/navegacao";
import { encerrarSessaoSuporte } from "@/features/suporte/acoes";
import { exigirContexto } from "@/lib/contexto";
import { formatarDataHora } from "@/lib/format";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const ctx = await exigirContexto();
  const { supabase } = ctx;
  const est = ctx.estabelecimento.id;
  const gestor = ctx.perfil === "gestor";

  const [alertas, solicitacoes, pedidos, respondidas] = await Promise.all([
    supabase.from("produto_em_alerta").select("id", { count: "exact", head: true }).eq("estabelecimento_id", est),
    supabase
      .from("solicitacao_reposicao")
      .select("id", { count: "exact", head: true })
      .eq("estabelecimento_id", est)
      .eq("status", "aberta"),
    gestor
      ? supabase
          .from("pedido")
          .select("id", { count: "exact", head: true })
          .eq("estabelecimento_id", est)
          .eq("status", "aguardando_aprovacao")
      : Promise.resolve({ count: 0 }),
    gestor ? cotacoesRespondidas(supabase, est) : Promise.resolve([]),
  ]);
  const contagens = {
    // Para o gestor, cotação respondida também é alerta: falta gerar o pedido.
    alertas: (alertas.count ?? 0) + respondidas.length,
    solicitacoes: solicitacoes.count ?? 0,
    pedidos: pedidos.count ?? 0,
    cotacoes: respondidas.length,
  };
  const maisRecente = respondidas[0];

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <BarraLateral
        perfil={ctx.perfil}
        ehDemo={ctx.estabelecimento.ehDemo}
        contagens={contagens}
        estabelecimento={ctx.estabelecimento.nome}
        nome={ctx.nome}
      />
      <div className="flex min-w-0 flex-col">
        {ctx.suporte && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-amber-100 px-4 py-2 text-sm text-amber-800 sm:px-6 lg:px-10">
            <LifeBuoy aria-hidden className="size-4 shrink-0" />
            <p className="min-w-0 flex-1">
              <strong className="font-semibold">Sessão de suporte</strong> em {ctx.estabelecimento.nome}. Motivo:{" "}
              {ctx.suporte.motivo}. Expira em {formatarDataHora(ctx.suporte.expiraEm)}. Tudo o que for feito fica
              registrado como suporte.
            </p>
            <div className="flex gap-2">
              <Link href="/suporte" className="inline-flex min-h-11 items-center rounded-lg px-2 font-semibold underline-offset-4 hover:underline">
                Painel do suporte
              </Link>
              <form action={encerrarSessaoSuporte}>
                <input type="hidden" name="sessao" value={ctx.suporte.sessaoId} />
                <button type="submit" className="min-h-11 rounded-lg bg-amber-800 px-3 font-semibold text-white hover:bg-amber-700">
                  Encerrar sessão
                </button>
              </form>
            </div>
          </div>
        )}
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 bg-deep-950 px-4 text-white lg:hidden">
          <Link href="/" aria-label="Início" className="rounded-lg">
            <SimboloMarca className="size-7" />
          </Link>
          <p className="min-w-0 flex-1 truncate text-[0.95rem] font-semibold">{ctx.estabelecimento.nome}</p>
          {ctx.estabelecimento.ehDemo && <Selo tom="escuro">Demonstração</Selo>}
        </header>
        <main className="flex-1 px-4 pt-6 pb-32 sm:px-6 lg:px-10 lg:pt-9 lg:pb-12">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
      <BarraInferior perfil={ctx.perfil} ehDemo={ctx.estabelecimento.ehDemo} contagens={contagens} nome={ctx.nome} />
      {maisRecente && (
        <AvisoCotacaoRespondida
          cotacaoId={maisRecente.id}
          respondidoEm={maisRecente.ultimaResposta}
          fornecedores={maisRecente.fornecedores}
          pendentes={respondidas.length}
        />
      )}
    </div>
  );
}
