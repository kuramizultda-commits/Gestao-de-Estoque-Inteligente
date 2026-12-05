"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { falha, traduzirErro, type Resultado } from "@/lib/acoes";
import { obterSessao } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";

const urlApp = () => process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

const esquemaLogin = z.object({
  email: z.email("Informe um e-mail válido."),
  senha: z.string().min(1, "Informe a senha."),
});

export async function entrar(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const lido = esquemaLogin.safeParse({ email: dados.get("email"), senha: dados.get("senha") });
  if (!lido.success) return falha(lido.error.issues[0].message);

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: lido.data.email,
    password: lido.data.senha,
  });
  if (error || !data.user) return falha(traduzirErro(error, "E-mail ou senha incorretos."));

  const [{ data: usuario }, { data: suporte }] = await Promise.all([
    supabase.from("usuario").select("ativo").eq("id", data.user.id).maybeSingle(),
    supabase.from("suporte_plataforma").select("ativo").eq("usuario_id", data.user.id).maybeSingle(),
  ]);

  if (usuario?.ativo) redirect("/");
  if (suporte?.ativo) redirect("/suporte");

  await supabase.auth.signOut();
  return falha("Este acesso está desativado. Fale com o gestor do estabelecimento.");
}

export async function sair() {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function recuperarSenha(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const email = z.email().safeParse(dados.get("email"));
  if (!email.success) return falha("Informe um e-mail válido.");
  const supabase = await criarClienteServidor();
  await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${urlApp()}/auth/callback?next=/redefinir-senha`,
  });
  // A resposta é a mesma exista ou não a conta: não revela quem é cliente.
  return { ok: true, mensagem: "Se o e-mail estiver cadastrado, enviaremos um link para criar uma nova senha." };
}

export async function redefinirSenha(_: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  const senha = String(dados.get("senha") ?? "");
  const confirmacao = String(dados.get("confirmacao") ?? "");
  if (senha.length < 8) return falha("A senha precisa ter pelo menos 8 caracteres.");
  if (senha !== confirmacao) return falha("As senhas não conferem.");

  const sessao = await obterSessao();
  if (!sessao) return falha("O link venceu. Peça um novo em “Esqueci a senha”.");
  const { error } = await sessao.supabase.auth.updateUser({ password: senha });
  if (error) return falha(traduzirErro(error));
  redirect("/");
}
