"use server";

import { falha, type Resultado } from "@/lib/acoes";
import { lerDecimal, lerInteiro } from "@/lib/format/numero";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { hashToken } from "./token";

const situacoes: Record<string, string> = {
  invalido: "Este link não é válido.",
  respondido: "Este orçamento já foi enviado. Obrigado.",
  encerrada: "Esta cotação foi encerrada pelo estabelecimento.",
  expirado: "O prazo deste link terminou. Peça um novo link ao estabelecimento.",
};

/**
 * RF14: resposta do fornecedor, sem conta. O token na URL é a credencial; o servidor
 * confere o hash e grava com a chave secreta. Preço de um fornecedor nunca volta para outro.
 */
export async function responderCotacao(token: string, _: Resultado<unknown>, dados: FormData): Promise<Resultado<unknown>> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return falha(situacoes.invalido);

  const itens: { item_cotacao_id: string; preco_unitario: number | null }[] = [];
  for (const [chave, valor] of dados) {
    if (!chave.startsWith("preco_")) continue;
    const id = chave.slice("preco_".length);
    const naoTem = dados.get(`nao_tem_${id}`) === "on";
    const preco = naoTem ? null : lerDecimal(valor);
    if (!naoTem && (preco === null || preco < 0)) return falha("Informe o preço de cada item ou marque “Não tenho”.");
    itens.push({ item_cotacao_id: id, preco_unitario: preco });
  }
  if (itens.length === 0 || itens.every((i) => i.preco_unitario === null)) {
    return falha("Informe o preço de pelo menos um item.");
  }

  const freteTexto = String(dados.get("frete") ?? "").trim();
  const frete = freteTexto ? lerDecimal(freteTexto) : 0;
  const prazoTexto = String(dados.get("prazo") ?? "").trim();
  const prazo = prazoTexto ? lerInteiro(prazoTexto) : null;
  const minimoTexto = String(dados.get("pedido_minimo") ?? "").trim();
  const minimo = minimoTexto ? lerDecimal(minimoTexto) : null;
  if (frete === null || frete < 0) return falha("Frete inválido. Use 0 se não houver.");
  if (prazoTexto && (prazo === null || prazo < 0)) return falha("Prazo de entrega inválido (em dias).");
  if (minimoTexto && (minimo === null || minimo < 0)) return falha("Pedido mínimo inválido.");

  const admin = criarClienteAdmin();
  const { data, error } = await admin.rpc("responder_cotacao_publica", {
    p_token_hash: hashToken(token),
    p_itens: itens,
    p_frete: frete,
    p_prazo_entrega_dias: prazo ?? undefined,
    p_pedido_minimo: minimo ?? undefined,
    p_observacao: String(dados.get("observacao") ?? "").trim() || undefined,
  });
  if (error) return falha("Não foi possível enviar agora. Tente de novo em instantes.");
  if (data !== "ok") return falha(situacoes[data] ?? situacoes.invalido);
  return { ok: true, mensagem: "Orçamento enviado." };
}
