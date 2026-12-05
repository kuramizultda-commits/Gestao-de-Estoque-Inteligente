import "server-only";

/** E-mail transacional pelo Resend (RF13). Sem SDK: uma chamada HTTP. */
export async function enviarEmail(para: string, assunto: string, texto: string): Promise<{ ok: boolean; erro?: string }> {
  const chave = process.env.RESEND_API_KEY;
  const remetente = process.env.EMAIL_REMETENTE;
  if (!chave) return { ok: false, erro: "E-mail não configurado (RESEND_API_KEY)." };
  if (!remetente) {
    return { ok: false, erro: "Remetente de e-mail não configurado. Use o link ou o WhatsApp por enquanto." };
  }

  const resposta = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: remetente, to: [para], subject: assunto, text: texto }),
  }).catch(() => null);

  if (!resposta?.ok) return { ok: false, erro: "O e-mail não foi enviado. Envie o link por outro canal." };
  return { ok: true };
}

export function textoCotacao(estabelecimento: string, fornecedor: string, url: string) {
  return [
    `Olá, ${fornecedor}.`,
    "",
    `${estabelecimento} solicita um orçamento. Informe preços, frete e prazo pelo link abaixo, sem precisar criar conta:`,
    url,
    "",
    "O link vale por 7 dias.",
    "",
    "EstoqueGestor by KuraMizu",
  ].join("\n");
}
