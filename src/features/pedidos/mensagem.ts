import { formatarData, formatarMoeda, formatarQuantidade } from "@/lib/format";

export type CanalEnvio = "link" | "email" | "whatsapp";

export type DadosMensagemPedido = {
  estabelecimento: string;
  fornecedor: string;
  codigo: string;
  itens: { nome: string; unidade: string; quantidade: number; preco: number }[];
  frete: number;
  prazoDias: number | null;
  /** Quando o fornecedor respondeu a cotação que originou o pedido. */
  orcamentoEm: string | null;
};

/** Código curto para o fornecedor citar na conversa. */
export const codigoPedido = (id: string) => id.replace(/-/g, "").slice(0, 8).toUpperCase();

/** O pedido confirmado, em texto simples: serve para WhatsApp, e-mail e para copiar. */
export function textoPedido(d: DadosMensagemPedido): string {
  const subtotal = d.itens.reduce((s, i) => s + i.quantidade * i.preco, 0);
  const linhas = d.itens.map(
    (i) => `• ${i.nome}: ${formatarQuantidade(i.quantidade, i.unidade)} × ${formatarMoeda(i.preco)} = ${formatarMoeda(i.quantidade * i.preco)}`,
  );
  return [
    `Olá, ${d.fornecedor}.`,
    "",
    `${d.estabelecimento} confirma o pedido nº ${d.codigo}, conforme o orçamento${d.orcamentoEm ? ` enviado em ${formatarData(d.orcamentoEm)}` : ""}:`,
    "",
    ...linhas,
    "",
    ...(d.frete > 0 ? [`Frete: ${formatarMoeda(d.frete)}`] : []),
    `Total: ${formatarMoeda(subtotal + d.frete)}`,
    ...(d.prazoDias != null ? [`Entrega combinada: em até ${d.prazoDias} ${d.prazoDias === 1 ? "dia" : "dias"}.`] : []),
    "",
    "Por favor, confirme o recebimento deste pedido e a data de entrega.",
    "",
    `${d.estabelecimento} · enviado pelo Zaiko System`,
  ].join("\n");
}

/**
 * Por onde o pedido volta ao fornecedor: o mesmo canal usado na cotação;
 * se a cotação foi só por link, o canal preferido do cadastro; por fim, o contato que existir.
 */
export function canalDoPedido(
  canalCotacao: CanalEnvio | null,
  canalPreferido: CanalEnvio | null,
  contato: { whatsapp: string | null; email: string | null },
): CanalEnvio {
  const possivel = (c: CanalEnvio | null): c is CanalEnvio =>
    (c === "whatsapp" && !!contato.whatsapp) || (c === "email" && !!contato.email);
  if (possivel(canalCotacao)) return canalCotacao;
  if (possivel(canalPreferido)) return canalPreferido;
  if (contato.whatsapp) return "whatsapp";
  if (contato.email) return "email";
  return "link";
}

/** Diferença de um preço em relação ao preço escolhido. */
export function variacao(preco: number, referencia: number) {
  const diferenca = Math.round((preco - referencia) * 10000) / 10000;
  const percentual = referencia > 0 ? (diferenca / referencia) * 100 : null;
  const sentido: "mais caro" | "mais barato" | "mesmo preço" =
    diferenca > 0 ? "mais caro" : diferenca < 0 ? "mais barato" : "mesmo preço";
  return { diferenca, percentual, sentido };
}
