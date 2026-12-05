import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BotaoEnviar, FormularioAcao, MensagemErro } from "@/components/formulario";
import { Campo, Input } from "@/components/ui/campo";
import { entrar } from "@/features/auth/acoes";
import { ehDesenvolvedor, obterContexto, obterSessao } from "@/lib/contexto";

export const metadata: Metadata = { title: "Entrar" };

export default async function PaginaLogin({ searchParams }: { searchParams: Promise<{ motivo?: string }> }) {
  const { motivo } = await searchParams;
  if (await obterSessao()) {
    if (await obterContexto()) redirect("/");
    if (await ehDesenvolvedor()) redirect("/suporte");
  }

  return (
    <>
      <h1 className="font-display text-2xl font-semibold tracking-tight text-deep-950">Entrar</h1>
      <p className="mt-1.5 text-mist-600">Use o e-mail e a senha cadastrados pelo gestor do estabelecimento.</p>
      {motivo === "sem-acesso" && (
        <MensagemErro className="mt-5">Este acesso está desativado ou sem estabelecimento vinculado.</MensagemErro>
      )}
      <FormularioAcao acao={entrar} className="mt-7 space-y-4">
        <Campo rotulo="E-mail" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required />
        </Campo>
        <Campo rotulo="Senha" htmlFor="senha">
          <Input id="senha" name="senha" type="password" autoComplete="current-password" required />
        </Campo>
        <BotaoEnviar className="w-full" tamanho="grande" pendente="Entrando…">
          Entrar
        </BotaoEnviar>
      </FormularioAcao>
      <p className="mt-6 text-center">
        <Link
          href="/recuperar-senha"
          className="inline-flex min-h-11 items-center px-2 text-[0.95rem] font-semibold text-flow-700 underline-offset-4 hover:underline"
        >
          Esqueci a senha
        </Link>
      </p>
    </>
  );
}
