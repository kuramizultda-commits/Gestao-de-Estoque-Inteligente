"use client";

import { ArrowDownToLine, ArrowUpFromLine, ClipboardCheck, Minus, Plus, Search, TriangleAlert, X } from "lucide-react";
import { useActionState, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { BotaoEnviar, MensagemErro } from "@/components/formulario";
import { BarraNivel } from "@/components/nivel";
import { Input, Rotulo } from "@/components/ui/campo";
import type { Resultado } from "@/lib/acoes";
import { formatarQuantidade } from "@/lib/format";
import { lerDecimal, paraCampo } from "@/lib/format/numero";
import { cn } from "@/lib/utils";
import { movimentar } from "./acoes";

type Produto = { id: string; nome: string; unidade: string; atual: number; minimo: number; categoria: string | null };
type Tipo = "saida" | "entrada" | "contagem";

const opcoesTipo: { valor: Tipo; rotulo: string; icone: typeof ArrowUpFromLine }[] = [
  { valor: "saida", rotulo: "Saída", icone: ArrowUpFromLine },
  { valor: "entrada", rotulo: "Entrada", icone: ArrowDownToLine },
  { valor: "contagem", rotulo: "Contagem", icone: ClipboardCheck },
];

const motivos: Record<Tipo, string[]> = {
  saida: ["Uso na produção", "Perda ou quebra", "Vencido", "Consumo interno"],
  entrada: ["Compra recebida", "Devolução", "Transferência"],
  contagem: ["Contagem de estoque", "Contagem semanal"],
};

export function FormMovimentar({
  produtos,
  produtoInicial,
  tipoInicial,
}: {
  produtos: Produto[];
  produtoInicial?: string;
  tipoInicial?: Tipo;
}) {
  const [produtoId, setProdutoId] = useState(produtoInicial && produtos.some((p) => p.id === produtoInicial) ? produtoInicial : "");
  const [tipo, setTipo] = useState<Tipo>(tipoInicial ?? "saida");
  const [quantidade, setQuantidade] = useState("");
  const [motivo, setMotivo] = useState(motivos[tipoInicial ?? "saida"][0]);
  const [busca, setBusca] = useState("");
  const [estado, executar] = useActionState<Resultado<unknown>, FormData>(async (anterior, dados) => {
    const resultado = await movimentar(anterior, dados);
    if (resultado.ok && resultado.mensagem) {
      toast.success(resultado.mensagem);
      setQuantidade("");
    }
    return resultado;
  }, { ok: true });
  const campoQtd = useRef<HTMLInputElement>(null);

  const produto = produtos.find((p) => p.id === produtoId);
  const qtd = lerDecimal(quantidade);

  const previsto = useMemo(() => {
    if (!produto || qtd === null) return null;
    if (tipo === "contagem") return qtd;
    return tipo === "entrada" ? produto.atual + qtd : produto.atual - qtd;
  }, [produto, qtd, tipo]);

  const insuficiente = previsto !== null && previsto < 0;
  const cruzaMinimo = produto && previsto !== null && !insuficiente && previsto <= produto.minimo;
  const invalida = quantidade !== "" && (qtd === null || qtd < 0 || (tipo !== "contagem" && qtd === 0));

  function trocarTipo(novo: Tipo) {
    setTipo(novo);
    setMotivo(motivos[novo][0]);
  }

  function passo(delta: number) {
    const base = qtd ?? 0;
    const novo = Math.max(0, Math.round((base + delta) * 1000) / 1000);
    setQuantidade(paraCampo(novo));
  }

  const lista = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    return produtos.filter((p) => !termo || p.nome.toLocaleLowerCase("pt-BR").includes(termo));
  }, [busca, produtos]);

  if (!produto) {
    return (
      <div className="rounded-2xl border border-mist-200 bg-white shadow-macia">
        <div className="border-b border-mist-200 p-4 sm:p-5">
          <Rotulo htmlFor="busca-produto">Qual produto?</Rotulo>
          <label className="relative mt-2 block">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-mist-500" />
            <Input
              id="busca-produto"
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar pelo nome"
              className="pl-10"
              autoComplete="off"
            />
          </label>
        </div>
        {lista.length === 0 ? (
          <p className="px-5 py-10 text-center text-mist-600">Nenhum produto com esse nome.</p>
        ) : (
          <ul className="max-h-[60dvh] divide-y divide-mist-200 overflow-y-auto">
            {lista.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    setProdutoId(p.id);
                    setTimeout(() => campoQtd.current?.focus(), 50);
                  }}
                  className="flex min-h-14 w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-mist-50 sm:px-5"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-deep-950">{p.nome}</span>
                    <BarraNivel className="mt-2" atual={p.atual} minimo={p.minimo} unidade={p.unidade} />
                  </span>
                  <span className="numeros w-24 shrink-0 text-right text-[0.95rem] text-deep-900">
                    {formatarQuantidade(p.atual, p.unidade)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <form action={executar} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <input type="hidden" name="produto" value={produto.id} />
      <input type="hidden" name="tipo" value={tipo} />

      <div className="space-y-5 rounded-2xl border border-mist-200 bg-white p-4 shadow-macia sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-mist-600">{produto.categoria ?? "Produto"}</p>
            <p className="font-display text-xl font-semibold tracking-tight text-deep-950">{produto.nome}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setProdutoId("");
              setQuantidade("");
            }}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-flow-700 hover:bg-flow-50"
          >
            <X aria-hidden className="size-4" />
            Trocar
          </button>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-deep-900">Tipo</legend>
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-mist-100 p-1">
            {opcoesTipo.map(({ valor, rotulo, icone: Icone }) => (
              <label
                key={valor}
                className={cn(
                  "flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl text-[0.95rem] font-semibold transition-[background-color,color,box-shadow] duration-150",
                  tipo === valor ? "bg-white text-deep-950 shadow-macia" : "text-mist-600 hover:text-deep-900",
                )}
              >
                <input
                  type="radio"
                  name="tipo-visual"
                  value={valor}
                  checked={tipo === valor}
                  onChange={() => trocarTipo(valor)}
                  className="sr-only"
                />
                <Icone aria-hidden className="size-[1.1rem]" />
                {rotulo}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <Rotulo htmlFor="quantidade">
            {tipo === "contagem" ? "Quantidade contada" : "Quantidade"} ({produto.unidade})
          </Rotulo>
          <div className="mt-2 flex items-stretch gap-2">
            <button
              type="button"
              onClick={() => passo(-1)}
              aria-label="Diminuir 1"
              className="grid size-16 shrink-0 place-items-center rounded-2xl border border-mist-300 bg-white text-deep-950 transition-colors hover:bg-mist-50 active:bg-mist-100"
            >
              <Minus aria-hidden className="size-6" />
            </button>
            <Input
              ref={campoQtd}
              id="quantidade"
              name="quantidade"
              inputMode="decimal"
              autoComplete="off"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              placeholder="0"
              aria-invalid={invalida || insuficiente}
              className="h-16 min-w-0 flex-1 rounded-2xl text-center text-3xl font-semibold tracking-tight"
              required
            />
            <button
              type="button"
              onClick={() => passo(1)}
              aria-label="Aumentar 1"
              className="grid size-16 shrink-0 place-items-center rounded-2xl border border-mist-300 bg-white text-deep-950 transition-colors hover:bg-mist-50 active:bg-mist-100"
            >
              <Plus aria-hidden className="size-6" />
            </button>
          </div>
          {invalida && <p className="mt-1.5 text-sm text-pink-700">Use números, por exemplo 2,5.</p>}
        </div>

        <div>
          <Rotulo htmlFor="motivo">Motivo</Rotulo>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {motivos[tipo].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMotivo(m)}
                aria-pressed={motivo === m}
                className={cn(
                  "min-h-11 rounded-full border px-3.5 text-sm font-medium transition-colors",
                  motivo === m ? "border-flow-500 bg-flow-50 text-flow-700" : "border-mist-300 text-mist-700 hover:border-mist-400",
                )}
              >
                {m}
              </button>
            ))}
          </div>
          <Input id="motivo" name="motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} className="mt-2" required />
        </div>
      </div>

      <aside className="space-y-4 rounded-2xl border border-mist-200 bg-white p-4 shadow-macia sm:p-6 lg:sticky lg:top-8">
        <div>
          <div className="flex items-baseline justify-between">
            <p className="text-sm text-mist-600">Nível</p>
            <p className="numeros text-sm text-mist-600">mín. {formatarQuantidade(produto.minimo, produto.unidade)}</p>
          </div>
          <p className="numeros mt-1 flex flex-wrap items-baseline gap-x-2 text-deep-950">
            <span className={cn("text-2xl font-semibold tracking-tight", previsto !== null && "text-mist-500 line-through decoration-1")}>
              {formatarQuantidade(produto.atual, produto.unidade)}
            </span>
            {previsto !== null && !insuficiente && (
              <span className="text-2xl font-semibold tracking-tight">→ {formatarQuantidade(previsto, produto.unidade)}</span>
            )}
          </p>
          <BarraNivel
            className="mt-3"
            tamanho="grande"
            atual={produto.atual}
            minimo={produto.minimo}
            unidade={produto.unidade}
            previsto={insuficiente ? 0 : previsto}
          />
        </div>

        <div aria-live="polite" className="min-h-6 text-sm">
          {insuficiente ? (
            <p className="flex items-start gap-2 font-medium text-pink-700">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              Estoque insuficiente: o saldo é {formatarQuantidade(produto.atual, produto.unidade)}.
            </p>
          ) : cruzaMinimo ? (
            <p className="flex items-start gap-2 font-medium text-amber-700">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              {produto.atual > produto.minimo ? "Vai ficar abaixo do mínimo. O gestor será avisado." : "Continua abaixo do mínimo."}
            </p>
          ) : previsto !== null ? (
            <p className="text-mist-600">Acima do mínimo.</p>
          ) : (
            <p className="text-mist-600">Informe a quantidade para ver o nível depois do lançamento.</p>
          )}
        </div>

        {!estado.ok && <MensagemErro>{estado.erro}</MensagemErro>}

        <BotaoEnviar
          tamanho="grande"
          className="w-full"
          disabled={qtd === null || invalida || insuficiente}
          pendente="Registrando…"
        >
          {tipo === "saida" ? "Registrar saída" : tipo === "entrada" ? "Registrar entrada" : "Registrar contagem"}
        </BotaoEnviar>
      </aside>
    </form>
  );
}
