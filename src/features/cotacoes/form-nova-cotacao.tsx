"use client";

import { ArrowRight, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { BotaoEnviar, MensagemErro, ProvedorEnvio, useEnvio } from "@/components/formulario";
import { BarraNivel } from "@/components/nivel";
import { Painel } from "@/components/pagina";
import { estiloBotao } from "@/components/ui/button";
import { Input, Opcao, Select } from "@/components/ui/campo";
import { formatarQuantidade } from "@/lib/format";
import { paraCampo } from "@/lib/format/numero";
import { criarCotacao } from "./acoes";
import { LinksFornecedores } from "./links-fornecedores";

type Produto = {
  id: string;
  nome: string;
  unidade: string;
  atual: number;
  minimo: number;
  sugerida: number;
  fornecedores: string[];
};
type Fornecedor = { id: string; nome: string; canal: "link" | "email" | "whatsapp"; contato: string | null };

const nomeCanal = { link: "link", email: "e-mail", whatsapp: "WhatsApp" };

export function FormNovaCotacao({
  produtos,
  fornecedores,
  selecionadosIniciais,
}: {
  produtos: Produto[];
  fornecedores: Fornecedor[];
  selecionadosIniciais: string[];
}) {
  const [selecionados, setSelecionados] = useState<string[]>(selecionadosIniciais);
  const { estado, pendente, aoEnviar } = useEnvio(criarCotacao);
  const porId = useMemo(() => new Map(produtos.map((p) => [p.id, p])), [produtos]);
  const sugeridos = useMemo(
    () => new Set(selecionados.flatMap((id) => porId.get(id)?.fornecedores ?? [])),
    [selecionados, porId],
  );
  const [marcados, setMarcados] = useState<Set<string> | null>(null);
  const fornecedoresMarcados = marcados ?? sugeridos;

  if (estado.ok && estado.dados) {
    return (
      <Painel
        titulo="Links da cotação"
        acao={
          <Link href={`/cotacoes/${estado.dados.cotacaoId}`} className={estiloBotao({ tamanho: "pequeno" })}>
            Acompanhar respostas
            <ArrowRight aria-hidden />
          </Link>
        }
      >
        <LinksFornecedores links={estado.dados.links} />
      </Painel>
    );
  }

  const disponiveis = produtos.filter((p) => !selecionados.includes(p.id));

  return (
    <form onSubmit={aoEnviar} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
      <ProvedorEnvio pendente={pendente}>
        <Painel titulo={`Itens (${selecionados.length})`}>
          {selecionados.length === 0 ? (
            <p className="px-5 py-8 text-center text-mist-600">Adicione os produtos que precisa comprar.</p>
          ) : (
            <ul className="divide-y divide-mist-200">
              {selecionados.map((id) => {
                const p = porId.get(id);
                if (!p) return null;
                return (
                  <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
                    <input type="hidden" name="produtos" value={id} />
                    <div className="min-w-0 flex-1 basis-48">
                      <p className="truncate font-semibold text-deep-950">{p.nome}</p>
                      <BarraNivel className="mt-1.5 max-w-64" atual={p.atual} minimo={p.minimo} unidade={p.unidade} />
                      <p className="numeros mt-1 text-sm text-mist-600">
                        {formatarQuantidade(p.atual, p.unidade)} · mín. {formatarQuantidade(p.minimo, p.unidade)}
                      </p>
                    </div>
                    <label className="flex items-center gap-2">
                      <span className="sr-only">Quantidade de {p.nome}</span>
                      <Input
                        name={`quantidade_${id}`}
                        inputMode="decimal"
                        defaultValue={paraCampo(p.sugerida)}
                        className="w-24 text-right"
                        required
                      />
                      <span className="w-10 text-sm text-mist-600">{p.unidade}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setSelecionados((s) => s.filter((x) => x !== id))}
                      className="grid size-11 place-items-center rounded-xl text-mist-500 hover:bg-mist-100 hover:text-pink-700"
                      aria-label={`Remover ${p.nome}`}
                    >
                      <Trash2 aria-hidden className="size-[1.1rem]" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {disponiveis.length > 0 && (
            <div className="flex items-center gap-2 border-t border-mist-200 px-4 py-3 sm:px-5">
              <Plus aria-hidden className="size-4 shrink-0 text-mist-500" />
              <label className="flex-1">
                <span className="sr-only">Adicionar produto</span>
                <Select value="" onChange={(e) => e.target.value && setSelecionados((s) => [...s, e.target.value])}>
                  <option value="">Adicionar produto…</option>
                  {disponiveis.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </Select>
              </label>
            </div>
          )}
        </Painel>

        <div className="space-y-5 lg:sticky lg:top-8">
          <Painel titulo="Fornecedores">
            {fornecedores.length === 0 ? (
              <p className="px-5 py-5 text-sm text-mist-600">
                Nenhum fornecedor ativo.{" "}
                <Link href="/fornecedores/novo" className="font-semibold text-flow-700 hover:underline">
                  Cadastrar
                </Link>
              </p>
            ) : (
              <div className="p-2">
                {fornecedores.map((f) => (
                  <Opcao
                    key={f.id}
                    name="fornecedores"
                    value={f.id}
                    checked={fornecedoresMarcados.has(f.id)}
                    onChange={(e) => {
                      const novo = new Set(fornecedoresMarcados);
                      if (e.target.checked) novo.add(f.id);
                      else novo.delete(f.id);
                      setMarcados(novo);
                    }}
                    rotulo={f.nome}
                    descricao={`por ${nomeCanal[f.canal]}${sugeridos.has(f.id) ? " · fornece estes itens" : ""}`}
                  />
                ))}
              </div>
            )}
            <p className="border-t border-mist-200 px-5 py-3 text-sm text-mist-600">
              Cada fornecedor recebe um link próprio, válido por 7 dias, e não vê o preço dos outros.
            </p>
          </Painel>
          {!estado.ok && <MensagemErro>{estado.erro}</MensagemErro>}
          <BotaoEnviar
            tamanho="grande"
            className="w-full"
            disabled={selecionados.length === 0 || fornecedoresMarcados.size === 0}
            pendente="Criando links…"
          >
            Criar cotação e links
          </BotaoEnviar>
        </div>
      </ProvedorEnvio>
    </form>
  );
}
