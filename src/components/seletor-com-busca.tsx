"use client";

import { Search } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { Input, Opcao, Select } from "@/components/ui/campo";
import { cn } from "@/lib/utils";

export type ItemSelecionavel = {
  id: string;
  nome: string;
  /** Texto pequeno sob o nome (ex.: categoria, unidade, "inativo"). */
  detalhe?: string | null;
  /** Agrupamento usado no filtro (ex.: categoria). */
  grupo?: string | null;
};

const normalizar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-BR");

/**
 * Lista de caixas de seleção com busca por nome, filtro por grupo e "só os marcados".
 * Os itens escondidos pela busca continuam no formulário: o que foi marcado não se perde.
 */
export function SeletorComBusca({
  name,
  itens,
  selecionadosIniciais = [],
  rotuloBusca = "Buscar",
  rotuloGrupo = "Todas as categorias",
  aoMudar,
  className,
}: {
  name: string;
  itens: ItemSelecionavel[];
  selecionadosIniciais?: string[];
  rotuloBusca?: string;
  rotuloGrupo?: string;
  aoMudar?: (quantidade: number) => void;
  className?: string;
}) {
  const idBase = useId();
  const [selecionados, setSelecionados] = useState(() => new Set(selecionadosIniciais));
  const [busca, setBusca] = useState("");
  const [grupo, setGrupo] = useState("");
  const [soMarcados, setSoMarcados] = useState(false);

  const grupos = useMemo(
    () => [...new Set(itens.map((i) => i.grupo).filter((g): g is string => Boolean(g)))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [itens],
  );

  const termo = normalizar(busca.trim());
  const visivel = (i: ItemSelecionavel) =>
    (!termo || normalizar(i.nome).includes(termo)) &&
    (!grupo || (grupo === "__sem" ? !i.grupo : i.grupo === grupo)) &&
    (!soMarcados || selecionados.has(i.id));
  const visiveis = itens.filter(visivel);

  function atualizar(novo: Set<string>) {
    setSelecionados(novo);
    aoMudar?.(novo.size);
  }

  function alternar(id: string, marcado: boolean) {
    const novo = new Set(selecionados);
    if (marcado) novo.add(id);
    else novo.delete(id);
    atualizar(novo);
  }

  function marcarVisiveis(marcar: boolean) {
    const novo = new Set(selecionados);
    for (const i of visiveis) {
      if (marcar) novo.add(i.id);
      else novo.delete(i.id);
    }
    atualizar(novo);
  }

  const todosVisiveisMarcados = visiveis.length > 0 && visiveis.every((i) => selecionados.has(i.id));

  return (
    <div className={className}>
      <div className="space-y-2 border-b border-mist-200 p-3">
        <label className="relative block">
          <span className="sr-only">{rotuloBusca}</span>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-mist-500" />
          <Input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder={rotuloBusca}
            className="pl-10"
            autoComplete="off"
            // Enter na busca não envia o formulário inteiro.
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          />
        </label>
        {grupos.length > 0 && (
          <label className="block">
            <span className="sr-only">{rotuloGrupo}</span>
            <Select value={grupo} onChange={(e) => setGrupo(e.target.value)}>
              <option value="">{rotuloGrupo}</option>
              {grupos.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
              {itens.some((i) => !i.grupo) && <option value="__sem">Sem categoria</option>}
            </Select>
          </label>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
          <span className="numeros text-mist-600" aria-live="polite">
            {selecionados.size} {selecionados.size === 1 ? "marcado" : "marcados"} de {itens.length}
          </span>
          <span className="flex gap-1">
            <button
              type="button"
              aria-pressed={soMarcados}
              onClick={() => setSoMarcados((v) => !v)}
              className={cn(
                "inline-flex min-h-11 items-center rounded-lg px-2.5 font-semibold transition-colors",
                soMarcados ? "bg-flow-50 text-flow-700" : "text-mist-700 hover:bg-mist-100",
              )}
            >
              Só marcados
            </button>
            <button
              type="button"
              disabled={visiveis.length === 0}
              onClick={() => marcarVisiveis(!todosVisiveisMarcados)}
              className="inline-flex min-h-11 items-center rounded-lg px-2.5 font-semibold text-flow-700 transition-colors hover:bg-flow-50 disabled:opacity-50"
            >
              {todosVisiveisMarcados ? "Desmarcar" : "Marcar"} {termo || grupo || soMarcados ? "visíveis" : "todos"}
            </button>
          </span>
        </div>
      </div>

      <div className="max-h-80 overflow-y-auto p-2" id={`${idBase}-lista`}>
        {itens.map((i) => (
          <Opcao
            key={i.id}
            name={name}
            value={i.id}
            checked={selecionados.has(i.id)}
            onChange={(e) => alternar(i.id, e.target.checked)}
            rotulo={i.nome}
            descricao={i.detalhe ?? undefined}
            className={visivel(i) ? undefined : "hidden"}
          />
        ))}
        {visiveis.length === 0 && (
          <p className="px-3 py-6 text-center text-sm text-mist-600">
            {soMarcados && !termo && !grupo ? "Nenhum item marcado ainda." : "Nada encontrado com essa busca."}
          </p>
        )}
      </div>
    </div>
  );
}
