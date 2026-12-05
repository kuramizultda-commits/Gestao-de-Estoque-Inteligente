"use client";

import { ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MensagemErro } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import { Campo, Input } from "@/components/ui/campo";
import { criarClienteNavegador } from "@/lib/supabase/client";

type Etapa =
  | { tipo: "carregando" }
  | { tipo: "cadastrar"; fatorId: string; qr: string; segredo: string }
  | { tipo: "verificar"; fatorId: string };

/** Suporte exige segundo fator (aal2): cadastro do app autenticador na primeira vez, código nas seguintes. */
export function SegundoFator() {
  const router = useRouter();
  const [etapa, setEtapa] = useState<Etapa>({ tipo: "carregando" });
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const supabase = criarClienteNavegador();
    (async () => {
      const { data } = await supabase.auth.mfa.listFactors();
      const verificado = data?.totp.find((f) => f.status === "verified");
      if (verificado) return setEtapa({ tipo: "verificar", fatorId: verificado.id });
      for (const f of data?.all ?? []) if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
      const { data: novo, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "EstoqueGestor suporte" });
      if (error || !novo) return setErro("Não foi possível iniciar o cadastro do segundo fator.");
      setEtapa({ tipo: "cadastrar", fatorId: novo.id, qr: novo.totp.qr_code, segredo: novo.totp.secret });
    })();
  }, []);

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    if (etapa.tipo === "carregando") return;
    setEnviando(true);
    setErro(null);
    const supabase = criarClienteNavegador();
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: etapa.fatorId, code: codigo.trim() });
    setEnviando(false);
    if (error) return setErro("Código inválido ou vencido. Confira o relógio do celular e tente de novo.");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-mist-200 bg-white p-5 shadow-macia sm:p-7">
      <span className="grid size-12 place-items-center rounded-2xl bg-flow-50 text-flow-600">
        <ShieldCheck aria-hidden className="size-6" />
      </span>
      <h1 className="mt-4 font-display text-xl font-semibold tracking-tight text-deep-950">Segundo fator</h1>
      {etapa.tipo === "carregando" && !erro && <p className="mt-2 text-mist-600">Preparando…</p>}
      {etapa.tipo === "cadastrar" && (
        <>
          <p className="mt-2 text-[0.95rem] text-mist-700">
            O acesso de suporte exige um app autenticador (Google Authenticator, 1Password, Authy). Leia o QR code e informe o
            código de 6 dígitos.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element -- QR em data URL gerado pelo Supabase */}
          <img src={etapa.qr} alt="QR code para o app autenticador" className="mx-auto mt-4 size-48 rounded-xl border border-mist-200 p-2" />
          <p className="mt-2 text-center font-mono text-xs break-all text-mist-600 select-all">{etapa.segredo}</p>
        </>
      )}
      {etapa.tipo === "verificar" && <p className="mt-2 text-[0.95rem] text-mist-700">Informe o código do app autenticador.</p>}
      {etapa.tipo !== "carregando" && (
        <form onSubmit={confirmar} className="mt-5 space-y-3">
          <Campo rotulo="Código" htmlFor="codigo">
            <Input
              id="codigo"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              className="text-center text-2xl tracking-[0.4em]"
              required
            />
          </Campo>
          <Button type="submit" className="w-full" disabled={codigo.length !== 6 || enviando}>
            {enviando ? "Verificando…" : "Confirmar"}
          </Button>
        </form>
      )}
      {erro && <MensagemErro className="mt-3">{erro}</MensagemErro>}
    </div>
  );
}
