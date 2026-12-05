import { Marca } from "@/components/marca";

// Telas de acesso: faixa azul-profunda com a marca e a régua de níveis; formulário no chão claro.
const niveis = [
  { nome: "Farinha de trigo", atual: 0.72, minimo: 0.42 },
  { nome: "Manteiga sem sal", atual: 0.3, minimo: 0.45 },
  { nome: "Café em grãos", atual: 0.58, minimo: 0.35 },
  { nome: "Ovos", atual: 0.22, minimo: 0.4 },
];

export default function LayoutAuth({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative flex flex-col justify-between overflow-hidden bg-deep-950 px-6 pt-8 pb-10 text-white sm:px-10 lg:min-h-dvh lg:px-14 lg:py-12">
        <Marca />
        <div className="mt-10 hidden max-w-md lg:block">
          <p className="font-display text-4xl leading-[1.12] font-semibold tracking-tight text-balance">
            O estoque avisa antes de faltar.
          </p>
          <p className="mt-4 max-w-sm text-flow-100/75">
            Níveis, alertas de mínimo, cotação com fornecedores e aprovação de compras no mesmo lugar.
          </p>
          <ul aria-hidden className="mt-10 space-y-4">
            {niveis.map((n) => {
              const baixo = n.atual <= n.minimo;
              return (
                <li key={n.nome}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span className="text-flow-100/85">{n.nome}</span>
                    {baixo && <span className="font-semibold text-amber-500">Abaixo do mínimo</span>}
                  </div>
                  <div className="relative h-2.5 rounded-full bg-white/[0.08]">
                    <div
                      className={baixo ? "h-full rounded-full bg-amber-500" : "h-full rounded-full bg-flow-500"}
                      style={{ width: `${n.atual * 100}%` }}
                    />
                    <div className="absolute -inset-y-0.5 w-0.5 rounded-full bg-white/70" style={{ left: `${n.minimo * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="mt-8 hidden text-sm text-flow-100/50 lg:block">EstoqueGestor by KuraMizu</p>
      </aside>
      <main className="flex items-start justify-center px-5 py-10 sm:px-8 lg:items-center lg:py-12">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
