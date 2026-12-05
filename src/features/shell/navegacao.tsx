"use client";

import {
  ArrowLeftRight,
  BellRing,
  Boxes,
  ChartColumn,
  ClipboardList,
  FileClock,
  Handshake,
  House,
  LogOut,
  type LucideIcon,
  Menu,
  Package,
  ReceiptText,
  RotateCcw,
  ShoppingCart,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Marca } from "@/components/marca";
import { sair } from "@/features/auth/acoes";
import { cn } from "@/lib/utils";

type Perfil = "gestor" | "equipe";
type Contagens = { alertas: number; solicitacoes: number; pedidos: number; cotacoes: number };

type Item = {
  href: string;
  rotulo: string;
  icone: LucideIcon;
  perfis: Perfil[];
  contagem?: keyof Contagens;
  grupo: number;
  soDemo?: boolean;
};

const itens: Item[] = [
  { href: "/", rotulo: "Início", icone: House, perfis: ["gestor", "equipe"], grupo: 1 },
  { href: "/estoque", rotulo: "Estoque", icone: Boxes, perfis: ["gestor", "equipe"], grupo: 1 },
  { href: "/estoque/movimentar", rotulo: "Movimentar", icone: ArrowLeftRight, perfis: ["gestor", "equipe"], grupo: 1 },
  { href: "/alertas", rotulo: "Alertas", icone: BellRing, perfis: ["gestor", "equipe"], contagem: "alertas", grupo: 1 },
  { href: "/solicitacoes", rotulo: "Solicitações", icone: ClipboardList, perfis: ["gestor", "equipe"], contagem: "solicitacoes", grupo: 1 },
  { href: "/cotacoes", rotulo: "Cotações", icone: Handshake, perfis: ["gestor"], contagem: "cotacoes", grupo: 2 },
  { href: "/pedidos", rotulo: "Pedidos", icone: ShoppingCart, perfis: ["gestor"], contagem: "pedidos", grupo: 2 },
  { href: "/produtos", rotulo: "Produtos", icone: Package, perfis: ["gestor"], grupo: 3 },
  { href: "/fornecedores", rotulo: "Fornecedores", icone: ReceiptText, perfis: ["gestor"], grupo: 3 },
  { href: "/historico", rotulo: "Histórico", icone: FileClock, perfis: ["gestor"], grupo: 4 },
  { href: "/financeiro", rotulo: "Financeiro", icone: ChartColumn, perfis: ["gestor"], grupo: 4 },
  { href: "/usuarios", rotulo: "Usuários", icone: Users, perfis: ["gestor"], grupo: 4 },
  { href: "/demo", rotulo: "Demonstração", icone: RotateCcw, perfis: ["gestor"], grupo: 5, soDemo: true },
];

function ativo(caminho: string, href: string) {
  if (href === "/") return caminho === "/";
  if (href === "/estoque") return caminho === "/estoque" || (caminho.startsWith("/estoque/") && !caminho.startsWith("/estoque/movimentar"));
  return caminho === href || caminho.startsWith(`${href}/`);
}

function filtrar(perfil: Perfil, ehDemo: boolean) {
  return itens.filter((i) => i.perfis.includes(perfil) && (!i.soDemo || ehDemo));
}

function Contador({ n, claro = false }: { n: number; claro?: boolean }) {
  if (!n) return null;
  return (
    <span
      className={cn(
        "numeros ml-auto min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold",
        claro ? "bg-amber-500 text-deep-950" : "bg-amber-100 text-amber-800",
      )}
    >
      {n > 99 ? "99+" : n}
    </span>
  );
}

export function BarraLateral({
  perfil,
  ehDemo,
  contagens,
  estabelecimento,
  nome,
}: {
  perfil: Perfil;
  ehDemo: boolean;
  contagens: Contagens;
  estabelecimento: string;
  nome: string;
}) {
  const caminho = usePathname();
  const lista = filtrar(perfil, ehDemo);

  return (
    <aside className="sticky top-0 hidden h-dvh flex-col bg-deep-950 text-flow-100 lg:flex">
      <div className="px-5 pt-6 pb-5">
        <Link href="/" className="rounded-lg">
          <Marca />
        </Link>
      </div>
      <div className="mx-3 mb-3 rounded-xl bg-white/[0.04] px-3 py-2.5">
        <p className="truncate text-sm font-semibold text-white">{estabelecimento}</p>
        <p className="mt-0.5 text-xs text-flow-200/70">{ehDemo ? "Demonstração" : perfil === "gestor" ? "Gestor" : "Equipe"}</p>
      </div>
      <nav aria-label="Principal" className="flex-1 overflow-y-auto px-3 pb-4">
        <ul className="space-y-0.5">
          {lista.map((item, i) => {
            const Icone = item.icone;
            const atual = ativo(caminho, item.href);
            const novoGrupo = i > 0 && lista[i - 1].grupo !== item.grupo;
            return (
              <li key={item.href} className={cn(novoGrupo && "mt-3 border-t border-white/[0.07] pt-3")}>
                <Link
                  href={item.href}
                  aria-current={atual ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.95rem] transition-colors",
                    atual ? "bg-flow-600 font-semibold text-white" : "text-flow-100/80 hover:bg-white/[0.06] hover:text-white",
                  )}
                >
                  <Icone aria-hidden className="size-[1.15rem] shrink-0" />
                  {item.rotulo}
                  {item.contagem && <Contador n={contagens[item.contagem]} claro />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="flex items-center gap-3 border-t border-white/[0.07] px-4 py-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-deep-700 text-sm font-semibold text-white">
          {nome.trim().charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm text-white">{nome}</span>
        <form action={sair}>
          <button
            type="submit"
            className="grid size-11 place-items-center rounded-xl text-flow-100/80 transition-colors hover:bg-white/[0.06] hover:text-white"
            aria-label="Sair"
            title="Sair"
          >
            <LogOut aria-hidden className="size-[1.15rem]" />
          </button>
        </form>
      </div>
    </aside>
  );
}

function Aba({ caminho, href, rotulo, icone: Icone, n }: { caminho: string; href: string; rotulo: string; icone: LucideIcon; n?: number }) {
  const atual = ativo(caminho, href);
  return (
    <Link
      href={href}
      aria-current={atual ? "page" : undefined}
      className={cn(
        "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-medium",
        atual ? "text-flow-700" : "text-mist-600",
      )}
    >
      <Icone aria-hidden className="size-[1.35rem]" strokeWidth={atual ? 2.25 : 1.75} />
      {rotulo}
      {!!n && (
        <span className="numeros absolute top-1.5 left-1/2 ml-2 min-w-5 rounded-full bg-amber-500 px-1 text-center text-[0.65rem] leading-5 font-bold text-deep-950">
          {n > 99 ? "99+" : n}
        </span>
      )}
    </Link>
  );
}

export function BarraInferior({
  perfil,
  ehDemo,
  contagens,
  nome,
}: {
  perfil: Perfil;
  ehDemo: boolean;
  contagens: Contagens;
  nome: string;
}) {
  const caminho = usePathname();
  // Guarda em qual rota o menu foi aberto: ao navegar, ele fecha sozinho.
  const [abertoEm, setAbertoEm] = useState<string | null>(null);
  const aberto = abertoEm === caminho;
  const setAberto = (valor: boolean) => setAbertoEm(valor ? caminho : null);
  const painel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    painel.current?.querySelector<HTMLElement>("a,button")?.focus();
    const fechar = (e: KeyboardEvent) => e.key === "Escape" && setAbertoEm(null);
    window.addEventListener("keydown", fechar);
    return () => window.removeEventListener("keydown", fechar);
  }, [aberto]);

  const principais = ["/", "/estoque", "/alertas"];
  const mais = filtrar(perfil, ehDemo).filter((i) => !principais.includes(i.href) && i.href !== "/estoque/movimentar");
  const maisAtivo = mais.some((i) => ativo(caminho, i.href));
  const contagemMais = perfil === "gestor" ? contagens.pedidos + contagens.solicitacoes + contagens.cotacoes : contagens.solicitacoes;

  return (
    <>
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-mist-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <div className="mx-auto flex max-w-lg items-end px-1">
          <Aba caminho={caminho} href="/" rotulo="Início" icone={House} />
          <Aba caminho={caminho} href="/estoque" rotulo="Estoque" icone={Boxes} />
          <div className="flex flex-1 justify-center">
            <Link
              href="/estoque/movimentar"
              aria-label="Movimentar estoque"
              aria-current={caminho.startsWith("/estoque/movimentar") ? "page" : undefined}
              className="-mt-5 mb-1 flex flex-col items-center gap-0.5 text-[0.7rem] font-semibold text-deep-950"
            >
              <span className="grid size-14 place-items-center rounded-2xl bg-flow-600 text-white shadow-elevada ring-4 ring-white transition-transform active:scale-95">
                <ArrowLeftRight aria-hidden className="size-6" />
              </span>
              Movimentar
            </Link>
          </div>
          <Aba caminho={caminho} href="/alertas" rotulo="Alertas" icone={BellRing} n={contagens.alertas} />
          <button
            type="button"
            onClick={() => setAberto(true)}
            aria-expanded={aberto}
            aria-haspopup="dialog"
            className={cn(
              "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-medium",
              maisAtivo ? "text-flow-700" : "text-mist-600",
            )}
          >
            <Menu aria-hidden className="size-[1.35rem]" />
            Mais
            {!!contagemMais && (
              <span className="absolute top-2 left-1/2 ml-2 size-2.5 rounded-full bg-amber-500 ring-2 ring-white" />
            )}
          </button>
        </div>
      </nav>

      {aberto && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            className="absolute inset-0 bg-deep-950/45 backdrop-blur-[2px]"
            onClick={() => setAberto(false)}
          />
          <div
            ref={painel}
            role="dialog"
            aria-modal="true"
            aria-label="Mais opções"
            className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-white px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-elevada motion-safe:animate-[subir_220ms_var(--ease-saida)]"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-mist-300" />
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="truncate text-sm text-mist-600">{nome}</p>
              <button
                type="button"
                onClick={() => setAberto(false)}
                className="grid size-11 place-items-center rounded-xl text-mist-600 hover:bg-mist-100"
                aria-label="Fechar"
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-1.5">
              {mais.map((item) => {
                const Icone = item.icone;
                const n = item.contagem ? contagens[item.contagem] : 0;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={ativo(caminho, item.href) ? "page" : undefined}
                      className="flex min-h-14 items-center gap-3 rounded-2xl bg-mist-50 px-3.5 text-[0.95rem] font-medium text-deep-950 aria-[current=page]:bg-flow-50 aria-[current=page]:text-flow-700"
                    >
                      <Icone aria-hidden className="size-5 shrink-0 text-flow-600" />
                      <span className="truncate">{item.rotulo}</span>
                      {!!n && <Contador n={n} />}
                    </Link>
                  </li>
                );
              })}
              <li className="col-span-2 mt-1">
                <form action={sair}>
                  <button
                    type="submit"
                    className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-3.5 text-[0.95rem] font-medium text-mist-700 hover:bg-mist-100"
                  >
                    <LogOut aria-hidden className="size-5" />
                    Sair
                  </button>
                </form>
              </li>
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
