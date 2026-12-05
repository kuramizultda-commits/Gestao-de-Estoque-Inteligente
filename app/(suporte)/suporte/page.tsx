import { ArrowRight, ChevronDown, LifeBuoy } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BotaoEnviar, FormularioAcao } from "@/components/formulario";
import { CabecalhoPagina, Painel } from "@/components/pagina";
import { BotaoLink } from "@/components/ui/button";
import { Campo, Input } from "@/components/ui/campo";
import { Selo } from "@/components/ui/selo";
import { criarCliente, encerrarSessaoSuporte, iniciarSessaoSuporte } from "@/features/suporte/acoes";
import { SegundoFator } from "@/features/suporte/segundo-fator";
import { FormNovoAcesso } from "@/features/usuarios/form-novo-usuario";
import { ehDesenvolvedor, obterContexto, obterSessao } from "@/lib/contexto";
import { formatarData, formatarDataHora } from "@/lib/format";

export const metadata: Metadata = { title: "Suporte" };

export default async function PaginaSuporte() {
  const sessao = await obterSessao();
  if (!sessao) redirect("/login");
  if (!(await ehDesenvolvedor())) redirect((await obterContexto()) ? "/" : "/login");
  if (sessao.aal !== "aal2") return <SegundoFator />;

  const { supabase, usuarioId } = sessao;
  const [{ data: estabelecimentos }, { data: ativa }] = await Promise.all([
    supabase.from("estabelecimento").select("id, nome, eh_demo, ativo, criado_em").order("nome"),
    supabase
      .from("sessao_suporte")
      .select("id, motivo, expira_em, estabelecimento_id")
      .eq("suporte_id", usuarioId)
      .is("encerrada_em", null)
      .gt("expira_em", new Date().toISOString())
      .maybeSingle(),
  ]);
  const nomeAtivo = estabelecimentos?.find((e) => e.id === ativa?.estabelecimento_id)?.nome;

  return (
    <>
      <CabecalhoPagina
        titulo="Clientes"
        descricao="Toda entrada em um cliente abre uma sessão de até 4 horas, com motivo, visível para o gestor dele."
      />

      {ativa && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-amber-100 px-4 py-3 text-amber-800 sm:px-5">
          <LifeBuoy aria-hidden className="size-5 shrink-0" />
          <p className="min-w-0 flex-1 text-[0.95rem]">
            Sessão aberta em <strong>{nomeAtivo}</strong> até {formatarDataHora(ativa.expira_em)}. Motivo: {ativa.motivo}
          </p>
          <BotaoLink href="/" tamanho="pequeno" variante="escuro">
            Voltar ao cliente
            <ArrowRight aria-hidden />
          </BotaoLink>
          <form action={encerrarSessaoSuporte}>
            <input type="hidden" name="sessao" value={ativa.id} />
            <button type="submit" className="min-h-11 rounded-xl px-3 text-sm font-semibold hover:bg-amber-50">
              Encerrar
            </button>
          </form>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <Painel>
          <ul className="divide-y divide-mist-200">
            {(estabelecimentos ?? []).map((e) => (
              <li key={e.id}>
                <details className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-mist-50 sm:px-5 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-semibold text-deep-950">{e.nome}</span>
                        {e.eh_demo && <Selo tom="info">Demonstração</Selo>}
                        {!e.ativo && <Selo>Inativo</Selo>}
                      </span>
                      <span className="block text-sm text-mist-600">Cliente desde {formatarData(e.criado_em)}</span>
                    </span>
                    <ChevronDown aria-hidden className="size-5 text-mist-400 transition-transform group-open:rotate-180" />
                  </summary>
                  <FormularioAcao acao={iniciarSessaoSuporte} className="flex flex-col gap-2 border-t border-mist-200 bg-mist-50/60 px-4 py-3 sm:flex-row sm:items-end sm:px-5">
                    <input type="hidden" name="estabelecimento" value={e.id} />
                    <Campo rotulo="Motivo do acesso" htmlFor={`motivo-${e.id}`} className="flex-1">
                      <Input id={`motivo-${e.id}`} name="motivo" required minLength={5} placeholder="Ex.: implantação do cadastro de produtos" />
                    </Campo>
                    <BotaoEnviar pendente="Abrindo…">Abrir sessão</BotaoEnviar>
                  </FormularioAcao>
                </details>
              </li>
            ))}
          </ul>
        </Painel>

        <Painel titulo="Novo cliente" as="aside">
          <FormNovoAcesso acao={criarCliente} campoEstabelecimento textoBotao="Criar cliente e gestor" />
        </Painel>
      </div>
    </>
  );
}
