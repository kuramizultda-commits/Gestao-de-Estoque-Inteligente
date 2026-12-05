"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { falha, traduzirErro, type Resultado } from "@/lib/acoes";
import { exigirGestor } from "@/lib/contexto";
import { senhaProvisoria } from "@/lib/senha";
import { criarClienteAdmin } from "@/lib/supabase/admin";

const esquema = z.object({
  nome: z.string().trim().min(2, "Informe o nome."),
  email: z.email("Informe um e-mail válido."),
  perfil: z.enum(["gestor", "equipe"], { error: "Escolha o perfil." }),
});

export type UsuarioCriado = { nome: string; email: string; senha: string };

/**
 * RF22: o gestor cria o acesso com senha provisória (mostrada uma vez).
 * Usa a chave secreta só depois de confirmar que quem pede é gestor deste estabelecimento.
 */
export async function criarUsuario(_: Resultado<unknown>, dados: FormData): Promise<Resultado<UsuarioCriado>> {
  const ctx = await exigirGestor();
  const lido = esquema.safeParse(Object.fromEntries(dados));
  if (!lido.success) return falha(lido.error.issues[0].message);

  const senha = senhaProvisoria();
  const admin = criarClienteAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email: lido.data.email,
    password: senha,
    email_confirm: true,
    user_metadata: { nome: lido.data.nome },
  });
  if (error || !data.user) {
    return falha(/already|registered|exists/i.test(error?.message ?? "") ? "Este e-mail já tem acesso ao EstoqueGestor." : traduzirErro(error));
  }

  const { error: erroUsuario } = await admin.from("usuario").insert({
    id: data.user.id,
    estabelecimento_id: ctx.estabelecimento.id,
    nome: lido.data.nome,
    perfil: lido.data.perfil,
  });
  if (erroUsuario) {
    await admin.auth.admin.deleteUser(data.user.id);
    return falha(traduzirErro(erroUsuario));
  }

  revalidatePath("/usuarios");
  return { ok: true, mensagem: "Acesso criado.", dados: { nome: lido.data.nome, email: lido.data.email, senha } };
}

export async function atualizarUsuario(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const ctx = await exigirGestor();
  const id = String(dados.get("id") ?? "");
  const perfil = String(dados.get("perfil") ?? "");
  const ativo = String(dados.get("ativo") ?? "") === "true";
  if (perfil !== "gestor" && perfil !== "equipe") return falha("Perfil inválido.");
  if (id === ctx.usuarioId) return falha("Não é possível alterar o próprio perfil ou desativar a si mesmo.");

  const { error } = await ctx.supabase.from("usuario").update({ perfil, ativo }).eq("id", id);
  if (error) return falha(traduzirErro(error));
  revalidatePath("/usuarios");
  return { ok: true, mensagem: ativo ? "Acesso atualizado." : "Acesso desativado." };
}
