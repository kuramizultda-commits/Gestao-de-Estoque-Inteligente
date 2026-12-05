import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BotaoEnviar, FormularioAcao } from "@/components/formulario";
import { Campo, Input } from "@/components/ui/campo";
import { recuperarSenha } from "@/features/auth/acoes";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function PaginaRecuperarSenha() {
  return (
    <>
      <Link
        href="/login"
        className="-ml-2 mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-mist-700 hover:text-deep-950"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Voltar para entrar
      </Link>
      <h1 className="font-display text-2xl font-semibold tracking-tight text-deep-950">Recuperar senha</h1>
      <p className="mt-1.5 text-mist-600">Enviaremos um link para criar uma nova senha. O link vale por 1 hora.</p>
      <FormularioAcao acao={recuperarSenha} limparAoConcluir className="mt-7 space-y-4">
        <Campo rotulo="E-mail" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required />
        </Campo>
        <BotaoEnviar className="w-full" tamanho="grande" pendente="Enviando…">
          Enviar link
        </BotaoEnviar>
      </FormularioAcao>
    </>
  );
}
