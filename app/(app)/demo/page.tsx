import { RotateCcw } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { BotaoEnviar, FormularioAcao } from "@/components/formulario";
import { CabecalhoPagina, Painel } from "@/components/pagina";
import { falha, traduzirErro, type Resultado } from "@/lib/acoes";
import { exigirGestor } from "@/lib/contexto";

export const metadata: Metadata = { title: "Demonstração" };

async function restaurar(): Promise<Resultado<unknown>> {
  "use server";
  const ctx = await exigirGestor();
  if (!ctx.estabelecimento.ehDemo) return falha("Este estabelecimento não é de demonstração.");
  const { error } = await ctx.supabase.rpc("restaurar_demonstracao", { p_estabelecimento_id: ctx.estabelecimento.id });
  if (error) return falha(traduzirErro(error));
  revalidatePath("/", "layout");
  return { ok: true, mensagem: "Demonstração restaurada ao estado inicial." };
}

export default async function PaginaDemo() {
  const ctx = await exigirGestor();
  if (!ctx.estabelecimento.ehDemo) notFound();

  return (
    <>
      <CabecalhoPagina
        titulo="Demonstração"
        descricao={`${ctx.estabelecimento.nome} é um estabelecimento fictício para apresentações comerciais.`}
      />
      <Painel className="max-w-2xl p-4 sm:p-6">
        <h2 className="font-semibold text-deep-950">Restaurar ao estado inicial</h2>
        <p className="mt-1.5 text-[0.95rem] text-mist-700">
          Apaga o que foi feito durante a apresentação e recarrega a padaria com 60 dias de histórico, quatro itens abaixo do
          mínimo, três fornecedores, uma cotação respondida e uma solicitação aberta da equipe. Os acessos de demonstração
          continuam os mesmos.
        </p>
        <p className="mt-3 text-sm text-mist-600">
          Roteiro sugerido em <span className="font-mono text-[0.8rem]">docs/roteiro-demonstracao.md</span>.
        </p>
        <FormularioAcao
          acao={restaurar}
          className="mt-5"
          confirmar="Restaurar a demonstração? Tudo o que foi feito nela será apagado."
        >
          <BotaoEnviar variante="escuro" pendente="Restaurando…">
            <RotateCcw aria-hidden />
            Restaurar demonstração
          </BotaoEnviar>
        </FormularioAcao>
      </Painel>
    </>
  );
}
