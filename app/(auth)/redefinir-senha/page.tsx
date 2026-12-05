import type { Metadata } from "next";
import Link from "next/link";
import { BotaoEnviar, FormularioAcao, MensagemErro } from "@/components/formulario";
import { Campo, Input } from "@/components/ui/campo";
import { redefinirSenha } from "@/features/auth/acoes";
import { obterSessao } from "@/lib/contexto";

export const metadata: Metadata = { title: "Nova senha" };

export default async function PaginaRedefinirSenha() {
  const sessao = await obterSessao();

  return (
    <>
      <h1 className="font-display text-2xl font-semibold tracking-tight text-deep-950">Nova senha</h1>
      {!sessao ? (
        <>
          <MensagemErro className="mt-5">O link venceu ou já foi usado.</MensagemErro>
          <p className="mt-6">
            <Link href="/recuperar-senha" className="font-semibold text-flow-700 underline-offset-4 hover:underline">
              Pedir um novo link
            </Link>
          </p>
        </>
      ) : (
        <>
          <p className="mt-1.5 text-mist-600">Use pelo menos 8 caracteres.</p>
          <FormularioAcao acao={redefinirSenha} className="mt-7 space-y-4">
            <Campo rotulo="Nova senha" htmlFor="senha">
              <Input id="senha" name="senha" type="password" autoComplete="new-password" minLength={8} required />
            </Campo>
            <Campo rotulo="Repita a senha" htmlFor="confirmacao">
              <Input id="confirmacao" name="confirmacao" type="password" autoComplete="new-password" minLength={8} required />
            </Campo>
            <BotaoEnviar className="w-full" tamanho="grande">
              Salvar e entrar
            </BotaoEnviar>
          </FormularioAcao>
        </>
      )}
    </>
  );
}
