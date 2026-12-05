import { formatarMoeda } from "@/lib/format";

/**
 * Ranking em barras horizontais: uma série, uma cor (flow), rótulo e valor em texto.
 * É uma tabela de verdade, então leitores de tela e impressão leem os números.
 */
export function RankingValores({
  linhas,
  legenda,
  vazio,
}: {
  linhas: { rotulo: string; valor: number; detalhe?: string }[];
  legenda: string;
  vazio: string;
}) {
  const maior = Math.max(...linhas.map((l) => l.valor), 0);
  const total = linhas.reduce((s, l) => s + l.valor, 0);
  if (linhas.length === 0 || maior === 0) return <p className="px-5 py-8 text-center text-sm text-mist-600">{vazio}</p>;

  return (
    <table className="w-full text-left text-[0.95rem]">
      <caption className="sr-only">{legenda}</caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">Item</th>
          <th scope="col">Valor</th>
          <th scope="col">Participação</th>
        </tr>
      </thead>
      <tbody>
        {linhas.map((l) => (
          <tr key={l.rotulo} className="group">
            <th scope="row" className="w-full px-4 pt-3 pb-1 font-normal sm:px-5">
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate text-deep-950">{l.rotulo}</span>
                <span className="numeros shrink-0 font-semibold text-deep-950">{formatarMoeda(l.valor)}</span>
              </span>
              <span className="mt-1.5 block h-2 rounded-full bg-mist-100">
                <span
                  className="block h-full rounded-full bg-flow-500 transition-colors group-hover:bg-flow-600"
                  style={{ width: `${Math.max(1.5, (l.valor / maior) * 100)}%` }}
                />
              </span>
              <span className="numeros mt-1 block text-xs text-mist-600">
                {Math.round((l.valor / total) * 100)}% do total{l.detalhe ? ` · ${l.detalhe}` : ""}
              </span>
            </th>
            <td className="sr-only">{formatarMoeda(l.valor)}</td>
            <td className="sr-only">{Math.round((l.valor / total) * 100)}%</td>
          </tr>
        ))}
        <tr>
          <td className="pb-2" />
        </tr>
      </tbody>
    </table>
  );
}
