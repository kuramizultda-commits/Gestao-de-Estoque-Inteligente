/** Resultado padrão das Server Actions: a interface mostra `erro` ou `mensagem`. */
export type Resultado<T = undefined> =
  | { ok: true; mensagem?: string; dados?: T }
  | { ok: false; erro: string };

export const estadoInicial = { ok: true } as Resultado<never>;

type ErroBanco = { message?: string; code?: string } | null | undefined;

/** Traduz erros do Postgres/Supabase para frases curtas em português. */
export function traduzirErro(erro: ErroBanco, padrao = "Não foi possível concluir. Tente de novo."): string {
  if (!erro) return padrao;
  const msg = erro.message ?? "";
  if (/row-level security|permission denied|insufficient_privilege/i.test(msg) || erro.code === "42501") {
    // As mensagens das nossas funções já vêm em português e explicam o motivo.
    if (/[áéíóúãõç]/i.test(msg) && !/permission denied/i.test(msg)) return msg;
    return "Sem permissão para esta ação.";
  }
  if (erro.code === "23505" || /duplicate key/i.test(msg)) return "Já existe um cadastro com esses dados.";
  if (erro.code === "23503" || /foreign key/i.test(msg)) {
    return /[áéíóúãõç]/i.test(msg) ? msg : "Registro em uso ou relacionado a outro cadastro.";
  }
  if (/invalid login credentials/i.test(msg)) return "E-mail ou senha incorretos.";
  if (/fetch failed|network/i.test(msg)) return "Sem conexão com o servidor. Verifique a internet.";
  // Mensagens das regras de negócio (raise exception) já estão em português.
  if (/[áéíóúãõç]/i.test(msg) || /^[A-ZÁÉÍÓÚ][^.]*$/.test(msg)) return msg;
  return padrao;
}

export const falha = (erro: string): Resultado<never> => ({ ok: false, erro });
