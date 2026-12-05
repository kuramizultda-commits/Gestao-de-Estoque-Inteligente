"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { falha, traduzirErro, type Resultado } from "@/lib/acoes";
import { ehDesenvolvedor, obterSessao } from "@/lib/contexto";
import { senhaProvisoria } from "@/lib/senha";
import { criarClienteAdmin } from "@/lib/supabase/admin";

async function exigirSuporteAal2() {
  const sessao = await obterSessao();
  if (!sessao || sessao.aal !== "aal2" || !(await ehDesenvolvedor())) return null;
  return sessao;
}

export async function iniciarSessaoSuporte(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const sessao = await exigirSuporteAal2();
  if (!sessao) return falha("Acesso restrito ao suporte com segundo fator.");
  const motivo = String(dados.get("motivo") ?? "").trim();
  const estabelecimento = String(dados.get("estabelecimento") ?? "");
  if (motivo.length < 5) return falha("Descreva o motivo do acesso (pelo menos 5 caracteres).");

  // Uma sessão por vez: encerra as anteriores antes de abrir outra.
  const { data: abertas } = await sessao.supabase
    .from("sessao_suporte")
    .select("id")
    .eq("suporte_id", sessao.usuarioId)
    .is("encerrada_em", null);
  for (const s of abertas ?? []) await sessao.supabase.rpc("encerrar_sessao_suporte", { p_sessao_id: s.id });

  const { error } = await sessao.supabase.rpc("iniciar_sessao_suporte", {
    p_estabelecimento_id: estabelecimento,
    p_motivo: motivo,
  });
  if (error) return falha(traduzirErro(error));
  redirect("/");
}

export async function encerrarSessaoSuporte(dados: FormData) {
  const sessao = await obterSessao();
  if (sessao) {
    await sessao.supabase.rpc("encerrar_sessao_suporte", { p_sessao_id: String(dados.get("sessao") ?? "") });
  }
  revalidatePath("/", "layout");
  redirect("/suporte");
}

const esquemaCliente = z.object({
  estabelecimento: z.string().trim().min(2, "Informe o nome do estabelecimento."),
  nome: z.string().trim().min(2, "Informe o nome do gestor."),
  email: z.email("Informe um e-mail válido para o gestor."),
});

export type NovoCliente = { nome: string; email: string; senha: string };

/** Implantação: cria o estabelecimento e o primeiro gestor, com senha provisória. */
export async function criarCliente(_: Resultado<unknown>, dados: FormData): Promise<Resultado<NovoCliente>> {
  const sessao = await exigirSuporteAal2();
  if (!sessao) return falha("Acesso restrito ao suporte com segundo fator.");
  const lido = esquemaCliente.safeParse(Object.fromEntries(dados));
  if (!lido.success) return falha(lido.error.issues[0].message);

  const { data: estId, error } = await sessao.supabase.rpc("criar_estabelecimento", {
    p_nome: lido.data.estabelecimento,
  });
  if (error || !estId) return falha(traduzirErro(error));

  const senha = senhaProvisoria();
  const admin = criarClienteAdmin();
  const { data: criado, error: erroAuth } = await admin.auth.admin.createUser({
    email: lido.data.email,
    password: senha,
    email_confirm: true,
    user_metadata: { nome: lido.data.nome },
  });
  if (erroAuth || !criado.user) {
    return falha(`Estabelecimento criado, mas o gestor não: ${traduzirErro(erroAuth, "e-mail já cadastrado?")}`);
  }
  const { error: erroUsuario } = await admin.from("usuario").insert({
    id: criado.user.id,
    estabelecimento_id: estId,
    nome: lido.data.nome,
    perfil: "gestor",
  });
  if (erroUsuario) return falha(traduzirErro(erroUsuario));

  revalidatePath("/suporte");
  return {
    ok: true,
    mensagem: "Cliente criado.",
    dados: { nome: lido.data.estabelecimento, email: lido.data.email, senha },
  };
}

