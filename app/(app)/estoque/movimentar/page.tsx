import { PackageSearch } from "lucide-react";
import type { Metadata } from "next";
import { CabecalhoPagina, EstadoVazio, Painel } from "@/components/pagina";
import { BotaoLink } from "@/components/ui/button";
import { listarProdutos } from "@/features/estoque/dados";
import { FormMovimentar } from "@/features/estoque/form-movimentar";
import { exigirContexto } from "@/lib/contexto";

export const metadata: Metadata = { title: "Movimentar" };

export default async function PaginaMovimentar({
  searchParams,
}: {
  searchParams: Promise<{ produto?: string; tipo?: string }>;
}) {
  const { produto, tipo } = await searchParams;
  const ctx = await exigirContexto();
  const produtos = await listarProdutos(ctx.supabase, ctx);
  const tipoInicial = tipo === "entrada" || tipo === "contagem" || tipo === "saida" ? tipo : undefined;

  return (
    <>
      <CabecalhoPagina
        titulo="Movimentar estoque"
        descricao="Entrada, saída ou contagem. O saldo e o histórico são atualizados na hora."
      />
      {produtos.length === 0 ? (
        <Painel>
          <EstadoVazio
            icone={PackageSearch}
            titulo="Nenhum produto para movimentar"
            acao={ctx.perfil === "gestor" && <BotaoLink href="/produtos/novo">Cadastrar produto</BotaoLink>}
          >
            Os lançamentos aparecem aqui depois que os produtos forem cadastrados.
          </EstadoVazio>
        </Painel>
      ) : (
        <FormMovimentar
          produtos={produtos.map(({ id, nome, unidade, atual, minimo, categoria }) => ({ id, nome, unidade, atual, minimo, categoria }))}
          produtoInicial={produto}
          tipoInicial={tipoInicial}
        />
      )}
    </>
  );
}
