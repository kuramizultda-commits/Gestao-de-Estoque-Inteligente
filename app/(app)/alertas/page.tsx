import { ChevronRight, CircleCheck, Handshake, MessageSquareReply } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CabecalhoPagina, EstadoVazio, Painel } from "@/components/pagina";
import { BotaoLink, Button } from "@/components/ui/button";
import { Selo } from "@/components/ui/selo";
import { listarAlertas } from "@/features/alertas/dados";
import { cotacoesRespondidas, type CotacaoRespondida } from "@/features/cotacoes/respondidas";
import { sugestaoReposicao } from "@/features/estoque/dados";
import { LinhaProduto } from "@/features/estoque/linha-produto";
import { BotaoPedirReposicao } from "@/features/estoque/pedir-reposicao";
import { exigirContexto } from "@/lib/contexto";
import { formatarData, formatarDataHora } from "@/lib/format";

export const metadata: Metadata = { title: "Alertas" };

export default async function PaginaAlertas() {
  const ctx = await exigirContexto();
  const gestor = ctx.perfil === "gestor";
  const [alertas, respondidas] = await Promise.all([
    listarAlertas(ctx.supabase, ctx.estabelecimento.id),
    gestor ? cotacoesRespondidas(ctx.supabase, ctx.estabelecimento.id) : Promise.resolve([]),
  ]);
  const painelRespondidas = respondidas.length > 0 && <PainelRespondidas cotacoes={respondidas} />;

  const descricao =
    alertas.length === 0
      ? "Nenhum item abaixo do mínimo."
      : `${alertas.length} ${alertas.length === 1 ? "item no mínimo ou abaixo" : "itens no mínimo ou abaixo"}. ${
          gestor ? "Selecione e gere uma cotação." : "Peça reposição ao gestor."
        }`;

  if (alertas.length === 0) {
    return (
      <>
        <CabecalhoPagina titulo="Alertas" descricao={descricao} />
        {painelRespondidas}
        <Painel>
          <EstadoVazio icone={CircleCheck} titulo="Estoque acima do mínimo" acao={<BotaoLink href="/estoque" variante="secundario">Ver estoque</BotaoLink>}>
            Quando um item chegar ao estoque mínimo, ele aparece aqui automaticamente.
          </EstadoVazio>
        </Painel>
      </>
    );
  }

  if (!gestor) {
    return (
      <>
        <CabecalhoPagina titulo="Alertas" descricao={descricao} />
        <Painel>
          <ul className="divide-y divide-mist-200">
            {alertas.map((p) => (
              <li key={p.id} className="px-4 py-3.5 sm:px-5">
                <LinhaProduto produto={p} className="p-0 sm:p-0" />
                <div className="mt-3 flex justify-end">
                  {p.solicitado ? (
                    <Selo tom="info">Reposição já solicitada</Selo>
                  ) : (
                    <BotaoPedirReposicao produtoId={p.id} sugerida={sugestaoReposicao(p.atual, p.minimo)} />
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Painel>
      </>
    );
  }

  return (
    <>
      <CabecalhoPagina titulo="Alertas" descricao={descricao} />
      {painelRespondidas}
      <form action="/cotacoes/nova" method="get">
        <Painel
          titulo="Abaixo do mínimo"
          acao={
            <Button type="submit" tamanho="pequeno">
              <Handshake aria-hidden />
              Gerar cotação
            </Button>
          }
        >
          <ul className="divide-y divide-mist-200">
            {alertas.map((p) => (
              <li key={p.id}>
                <label className="flex cursor-pointer items-center gap-1 pl-4 transition-colors hover:bg-mist-50 has-[:checked]:bg-flow-50/50 sm:pl-5">
                  <input
                    type="checkbox"
                    name="produtos"
                    value={p.id}
                    defaultChecked
                    className="size-5 shrink-0 accent-flow-600"
                    aria-label={`Incluir ${p.nome} na cotação`}
                  />
                  <LinhaProduto
                    produto={p}
                    className="flex-1"
                    lateral={p.solicitado ? <Selo tom="info" className="hidden sm:inline-flex">Solicitado</Selo> : undefined}
                  />
                </label>
              </li>
            ))}
          </ul>
        </Painel>
      </form>
    </>
  );
}

/** Cotações com resposta de fornecedor esperando a comparação e o pedido. */
function PainelRespondidas({ cotacoes }: { cotacoes: CotacaoRespondida[] }) {
  return (
    <Painel
      titulo={cotacoes.length === 1 ? "Cotação respondida: gere o pedido" : `${cotacoes.length} cotações respondidas: gere os pedidos`}
      className="mb-5 border-flow-200"
    >
      <ul className="divide-y divide-mist-200">
        {cotacoes.map((c) => (
          <li key={c.id}>
            <Link href={`/cotacoes/${c.id}`} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-flow-50/50 sm:px-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-flow-50 text-flow-700">
                <MessageSquareReply aria-hidden className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-deep-950">Cotação de {formatarData(c.criadoEm)}</span>
                <span className="block truncate text-sm text-mist-600">
                  {c.respondidas} de {c.total} responderam ({c.fornecedores.join(", ")}) · última resposta em{" "}
                  {formatarDataHora(c.ultimaResposta)}
                </span>
              </span>
              <span className="hidden shrink-0 text-sm font-semibold text-flow-700 sm:block">Comparar e gerar pedido</span>
              <ChevronRight aria-hidden className="size-5 shrink-0 text-mist-400" />
            </Link>
          </li>
        ))}
      </ul>
    </Painel>
  );
}
