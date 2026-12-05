import { Check, ClipboardList, Handshake, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BotaoEnviar, FormularioAcao } from "@/components/formulario";
import { BarraNivel } from "@/components/nivel";
import { CabecalhoPagina, EstadoVazio, Painel } from "@/components/pagina";
import { BotaoLink } from "@/components/ui/button";
import { Campo, Input, Select } from "@/components/ui/campo";
import { Selo } from "@/components/ui/selo";
import { listarProdutos, mapaUsuarios } from "@/features/estoque/dados";
import { resolverSolicitacao, solicitarReposicao } from "@/features/estoque/acoes";
import { exigirContexto } from "@/lib/contexto";
import { formatarDataHora, formatarQuantidade } from "@/lib/format";

export const metadata: Metadata = { title: "Solicitações" };

const status = {
  aberta: { rotulo: "Aberta", tom: "alerta" },
  atendida: { rotulo: "Atendida", tom: "sucesso" },
  recusada: { rotulo: "Recusada", tom: "neutro" },
} as const;

export default async function PaginaSolicitacoes() {
  const ctx = await exigirContexto();
  const { supabase } = ctx;
  const gestor = ctx.perfil === "gestor";

  const [{ data }, produtos, usuarios] = await Promise.all([
    supabase
      .from("solicitacao_reposicao")
      .select("id, produto_id, quantidade_sugerida, observacao, status, criado_em, solicitado_por, resolvido_em, produto(nome, unidade, estoque_atual, estoque_minimo)")
      .eq("estabelecimento_id", ctx.estabelecimento.id)
      .order("criado_em", { ascending: false })
      .limit(60),
    listarProdutos(supabase, ctx),
    mapaUsuarios(supabase, ctx.estabelecimento.id),
  ]);
  const lista = (data ?? []).sort((a, b) => Number(b.status === "aberta") - Number(a.status === "aberta"));
  const abertas = lista.filter((s) => s.status === "aberta").length;
  const autor = (id: string) => (id === ctx.usuarioId ? "Você" : (usuarios.get(id) ?? "Equipe"));

  return (
    <>
      <CabecalhoPagina
        titulo="Solicitações de reposição"
        descricao={
          gestor
            ? `${abertas} ${abertas === 1 ? "pedido aberto" : "pedidos abertos"} da equipe. Atenda, recuse ou transforme em cotação.`
            : "Peça reposição ao gestor quando um item estiver acabando."
        }
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <Painel>
          {lista.length === 0 ? (
            <EstadoVazio icone={ClipboardList} titulo="Nenhuma solicitação">
              {gestor
                ? "Quando alguém da equipe pedir reposição, o pedido aparece aqui."
                : "Use o formulário para pedir reposição de um item."}
            </EstadoVazio>
          ) : (
            <ul className="divide-y divide-mist-200">
              {lista.map((s) => {
                const p = s.produto;
                const st = status[s.status];
                return (
                  <li key={s.id} className="px-4 py-4 sm:px-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link href={`/estoque/${s.produto_id}`} className="font-semibold text-deep-950 hover:underline">
                          {p?.nome}
                        </Link>
                        <p className="mt-0.5 text-sm text-mist-600">
                          {autor(s.solicitado_por)} · {formatarDataHora(s.criado_em)}
                          {s.quantidade_sugerida && p && ` · sugere ${formatarQuantidade(Number(s.quantidade_sugerida), p.unidade)}`}
                        </p>
                        {s.observacao && <p className="mt-1.5 text-[0.95rem] text-deep-900">“{s.observacao}”</p>}
                      </div>
                      <Selo tom={st.tom}>{st.rotulo}</Selo>
                    </div>
                    {p && s.status === "aberta" && (
                      <BarraNivel
                        className="mt-3 max-w-md"
                        atual={Number(p.estoque_atual)}
                        minimo={Number(p.estoque_minimo)}
                        unidade={p.unidade}
                      />
                    )}
                    {gestor && s.status === "aberta" && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <BotaoLink href={`/cotacoes/nova?produtos=${s.produto_id}`} tamanho="pequeno">
                          <Handshake aria-hidden />
                          Cotar
                        </BotaoLink>
                        <FormularioAcao acao={resolverSolicitacao}>
                          <input type="hidden" name="id" value={s.id} />
                          <input type="hidden" name="status" value="atendida" />
                          <BotaoEnviar variante="secundario" tamanho="pequeno" pendente="Salvando…">
                            <Check aria-hidden />
                            Atendida
                          </BotaoEnviar>
                        </FormularioAcao>
                        <FormularioAcao acao={resolverSolicitacao}>
                          <input type="hidden" name="id" value={s.id} />
                          <input type="hidden" name="status" value="recusada" />
                          <BotaoEnviar variante="fantasma" tamanho="pequeno" pendente="Salvando…">
                            <X aria-hidden />
                            Recusar
                          </BotaoEnviar>
                        </FormularioAcao>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Painel>

        <Painel titulo="Nova solicitação" as="aside">
          <FormularioAcao acao={solicitarReposicao} limparAoConcluir className="space-y-3 p-4 sm:p-5">
            <Campo rotulo="Produto" htmlFor="sol-produto">
              <Select id="sol-produto" name="produto" required defaultValue="">
                <option value="" disabled>
                  Escolha o produto
                </option>
                {produtos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome} ({formatarQuantidade(p.atual, p.unidade)})
                  </option>
                ))}
              </Select>
            </Campo>
            <Campo rotulo="Quantidade sugerida" htmlFor="sol-qtd" opcional>
              <Input id="sol-qtd" name="quantidade" inputMode="decimal" />
            </Campo>
            <Campo rotulo="Observação" htmlFor="sol-obs" opcional>
              <Input id="sol-obs" name="observacao" placeholder="Ex.: acaba amanhã cedo" />
            </Campo>
            <BotaoEnviar className="w-full" pendente="Enviando…">
              Enviar ao gestor
            </BotaoEnviar>
          </FormularioAcao>
        </Painel>
      </div>
    </>
  );
}
