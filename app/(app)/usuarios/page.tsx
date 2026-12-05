import { LifeBuoy } from "lucide-react";
import type { Metadata } from "next";
import { BotaoEnviar, FormularioAcao } from "@/components/formulario";
import { CabecalhoPagina, Painel } from "@/components/pagina";
import { Selo } from "@/components/ui/selo";
import { atualizarUsuario, criarUsuario } from "@/features/usuarios/acoes";
import { FormNovoAcesso } from "@/features/usuarios/form-novo-usuario";
import { exigirGestor } from "@/lib/contexto";
import { formatarData, formatarDataHora } from "@/lib/format";
import { criarClienteAdmin } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Usuários" };

export default async function PaginaUsuarios() {
  const ctx = await exigirGestor();
  const { supabase } = ctx;
  const [{ data: usuarios }, { data: sessoes }] = await Promise.all([
    supabase
      .from("usuario")
      .select("id, nome, perfil, ativo, criado_em")
      .eq("estabelecimento_id", ctx.estabelecimento.id)
      .order("ativo", { ascending: false })
      .order("nome"),
    supabase
      .from("sessao_suporte")
      .select("id, motivo, iniciada_em, encerrada_em, expira_em")
      .eq("estabelecimento_id", ctx.estabelecimento.id)
      .order("iniciada_em", { ascending: false })
      .limit(10),
  ]);

  // E-mails ficam no Auth: lidos com a chave secreta, apenas para usuários deste estabelecimento.
  const admin = criarClienteAdmin();
  const emails = new Map(
    await Promise.all(
      (usuarios ?? []).map(async (u) => [u.id, (await admin.auth.admin.getUserById(u.id)).data.user?.email ?? ""] as const),
    ),
  );

  return (
    <>
      <CabecalhoPagina titulo="Usuários" descricao="Cada pessoa tem o próprio acesso. O perfil define o que ela vê e pode fazer." />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="space-y-5">
          <Painel>
            <ul className="divide-y divide-mist-200">
              {(usuarios ?? []).map((u) => {
                const eu = u.id === ctx.usuarioId;
                return (
                  <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 sm:px-5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-deep-900 text-sm font-semibold text-white">
                      {u.nome.trim().charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1 basis-40">
                      <p className="flex items-center gap-2 font-semibold text-deep-950">
                        <span className="truncate">{u.nome}</span>
                        {eu && <Selo tom="info">Você</Selo>}
                        {!u.ativo && <Selo>Desativado</Selo>}
                      </p>
                      <p className="truncate text-sm text-mist-600">
                        {emails.get(u.id)} · desde {formatarData(u.criado_em)}
                      </p>
                    </div>
                    {eu ? (
                      <Selo tom="escuro">{u.perfil === "gestor" ? "Gestor" : "Equipe"}</Selo>
                    ) : (
                      <div className="flex gap-2">
                        <FormularioAcao acao={atualizarUsuario}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="ativo" value={String(u.ativo)} />
                          <input type="hidden" name="perfil" value={u.perfil === "gestor" ? "equipe" : "gestor"} />
                          <BotaoEnviar variante="secundario" tamanho="pequeno" pendente="Salvando…" disabled={!u.ativo}>
                            {u.perfil === "gestor" ? "Gestor → Equipe" : "Equipe → Gestor"}
                          </BotaoEnviar>
                        </FormularioAcao>
                        <FormularioAcao acao={atualizarUsuario} confirmar={u.ativo ? `Desativar o acesso de ${u.nome}?` : undefined}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="perfil" value={u.perfil} />
                          <input type="hidden" name="ativo" value={String(!u.ativo)} />
                          <BotaoEnviar variante={u.ativo ? "perigoSutil" : "secundario"} tamanho="pequeno" pendente="Salvando…">
                            {u.ativo ? "Desativar" : "Reativar"}
                          </BotaoEnviar>
                        </FormularioAcao>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Painel>

          <Painel titulo="Acessos do suporte KuraMizu">
            {(sessoes ?? []).length === 0 ? (
              <p className="px-5 py-6 text-sm text-mist-600">O suporte ainda não acessou este estabelecimento.</p>
            ) : (
              <ul className="divide-y divide-mist-200">
                {(sessoes ?? []).map((s) => (
                  <li key={s.id} className="flex gap-3 px-4 py-3 sm:px-5">
                    <LifeBuoy aria-hidden className="mt-0.5 size-5 shrink-0 text-mist-500" />
                    <div className="min-w-0">
                      <p className="text-[0.95rem] text-deep-950">{s.motivo}</p>
                      <p className="text-sm text-mist-600">
                        {formatarDataHora(s.iniciada_em)} até{" "}
                        {formatarDataHora(s.encerrada_em ?? (new Date(s.expira_em) < new Date() ? s.expira_em : new Date().toISOString()))}
                        {!s.encerrada_em && new Date(s.expira_em) > new Date() && " (em andamento)"}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Painel>
        </div>

        <Painel titulo="Novo acesso" as="aside">
          <FormNovoAcesso acao={criarUsuario} />
        </Painel>
      </div>
    </>
  );
}
