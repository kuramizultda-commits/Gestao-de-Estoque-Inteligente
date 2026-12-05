import { FolderTree, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BotaoEnviar, FormularioAcao } from "@/components/formulario";
import { CabecalhoPagina, EstadoVazio, LinkVoltar, Painel } from "@/components/pagina";
import { Input } from "@/components/ui/campo";
import { listarCategorias, listarProdutos } from "@/features/estoque/dados";
import { criarCategoria, excluirCategoria, renomearCategoria } from "@/features/produtos/acoes-categoria";
import { exigirGestor } from "@/lib/contexto";

export const metadata: Metadata = { title: "Categorias" };

export default async function PaginaCategorias() {
  const ctx = await exigirGestor();
  const [categorias, produtos] = await Promise.all([
    listarCategorias(ctx.supabase, ctx.estabelecimento.id),
    listarProdutos(ctx.supabase, ctx, { incluirInativos: true }),
  ]);
  const qtd = new Map<string, number>();
  for (const p of produtos) if (p.categoriaId) qtd.set(p.categoriaId, (qtd.get(p.categoriaId) ?? 0) + 1);
  const semCategoria = produtos.filter((p) => !p.categoriaId).length;

  return (
    <>
      <CabecalhoPagina
        voltar={<LinkVoltar href="/produtos">Produtos</LinkVoltar>}
        titulo="Categorias"
        descricao="Agrupam os produtos nos filtros, no estoque e no painel financeiro."
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <Painel titulo={`Categorias (${categorias.length})`}>
          {categorias.length === 0 ? (
            <EstadoVazio icone={FolderTree} titulo="Nenhuma categoria ainda">
              Crie ao lado ou direto no cadastro de um produto.
            </EstadoVazio>
          ) : (
            <ul className="divide-y divide-mist-200">
              {categorias.map((c) => {
                const n = qtd.get(c.id) ?? 0;
                return (
                  <li key={c.id} className="flex flex-wrap items-start gap-x-3 gap-y-2 px-4 py-3 sm:px-5">
                    <FormularioAcao
                      acao={renomearCategoria}
                      className="flex min-w-0 flex-1 basis-64 flex-wrap gap-2 [&>[role=alert]]:mt-0 [&>[role=alert]]:basis-full"
                    >
                      <input type="hidden" name="id" value={c.id} />
                      <label className="min-w-0 flex-1">
                        <span className="sr-only">Nome da categoria {c.nome}</span>
                        <Input name="nome" defaultValue={c.nome} required autoComplete="off" />
                      </label>
                      <BotaoEnviar variante="secundario" pendente="Salvando…">
                        Renomear
                      </BotaoEnviar>
                    </FormularioAcao>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/produtos?categoria=${c.id}`}
                        className="numeros inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-flow-700 hover:underline"
                      >
                        {n} {n === 1 ? "produto" : "produtos"}
                      </Link>
                      <FormularioAcao
                        acao={excluirCategoria}
                        confirmar={
                          n > 0
                            ? `Excluir "${c.nome}"? ${n === 1 ? "O produto dela fica" : `Os ${n} produtos dela ficam`} sem categoria.`
                            : `Excluir "${c.nome}"?`
                        }
                      >
                        <input type="hidden" name="id" value={c.id} />
                        <BotaoEnviar variante="perigoSutil" tamanho="icone" pendente="" aria-label={`Excluir a categoria ${c.nome}`}>
                          <Trash2 aria-hidden />
                        </BotaoEnviar>
                      </FormularioAcao>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {semCategoria > 0 && (
            <p className="border-t border-mist-200 px-5 py-3 text-sm text-mist-600">
              <Link href="/produtos?categoria=__sem" className="font-semibold text-flow-700 hover:underline">
                {semCategoria} {semCategoria === 1 ? "produto está" : "produtos estão"} sem categoria
              </Link>
            </p>
          )}
        </Painel>

        <Painel titulo="Nova categoria">
          <FormularioAcao acao={criarCategoria} limparAoConcluir className="space-y-3 p-4 sm:p-5">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-deep-900">Nome</span>
              <Input name="nome" required placeholder="Ex.: Laticínios" autoComplete="off" />
            </label>
            <BotaoEnviar className="w-full" pendente="Criando…">
              Criar categoria
            </BotaoEnviar>
          </FormularioAcao>
        </Painel>
      </div>
    </>
  );
}
