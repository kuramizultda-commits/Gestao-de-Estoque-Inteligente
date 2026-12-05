import { CircleCheck, Handshake } from "lucide-react";
import type { Metadata } from "next";
import { CabecalhoPagina, EstadoVazio, Painel } from "@/components/pagina";
import { BotaoLink, Button } from "@/components/ui/button";
import { Selo } from "@/components/ui/selo";
import { listarAlertas } from "@/features/alertas/dados";
import { sugestaoReposicao } from "@/features/estoque/dados";
import { LinhaProduto } from "@/features/estoque/linha-produto";
import { BotaoPedirReposicao } from "@/features/estoque/pedir-reposicao";
import { exigirContexto } from "@/lib/contexto";

export const metadata: Metadata = { title: "Alertas" };

export default async function PaginaAlertas() {
  const ctx = await exigirContexto();
  const gestor = ctx.perfil === "gestor";
  const alertas = await listarAlertas(ctx.supabase, ctx.estabelecimento.id);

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
