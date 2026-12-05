import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { envSupabase } from "@/lib/env";
import { ehRotaPublica } from "@/lib/permissions/rotas";

/**
 * Renova a sessão e barra visitantes sem login. É só a primeira barreira:
 * quem garante a permissão é a RLS no banco (RNF05).
 */
export async function atualizarSessao(request: NextRequest) {
  const publica = ehRotaPublica(request.nextUrl.pathname);
  const env = envSupabase();

  if (!env) {
    return publica
      ? NextResponse.next({ request })
      : new NextResponse("Supabase não configurado. Veja .env.example.", { status: 503 });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(env.url, env.chave, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(lista, headers) {
        for (const { name, value } of lista) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of lista) response.cookies.set(name, value, options);
        for (const [nome, valor] of Object.entries(headers ?? {})) response.headers.set(nome, valor);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();

  if (!data?.claims && !publica) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/login";
    destino.search = "";
    return NextResponse.redirect(destino);
  }

  return response;
}
