import "server-only";
import type { criarClienteServidor } from "@/lib/supabase/server";
import { linkWhatsApp } from "@/lib/whatsapp";
import { canalDoPedido, codigoPedido, textoPedido, type CanalEnvio } from "./mensagem";

type Cliente = Awaited<ReturnType<typeof criarClienteServidor>>;

export type EnvioPedido = {
  pedidoId: string;
  codigo: string;
  fornecedor: string;
  canal: CanalEnvio;
  texto: string;
  assunto: string;
  whatsappUrl: string | null;
  email: string | null;
  mailtoUrl: string | null;
};

/** Monta, para cada pedido, a mensagem de confirmação e o canal por onde ela volta ao fornecedor. */
export async function envioDosPedidos(supabase: Cliente, estabelecimento: string, pedidoIds: string[]) {
  const mapa = new Map<string, EnvioPedido>();
  if (pedidoIds.length === 0) return mapa;

  const { data: pedidos } = await supabase
    .from("pedido")
    .select(
      "id, cotacao_id, fornecedor_id, frete, fornecedor(nome, whatsapp, email, canal_preferido, prazo_entrega_dias), item_pedido(quantidade, preco_unitario, produto(nome, unidade))",
    )
    .in("id", pedidoIds);

  const cotacoes = [...new Set((pedidos ?? []).map((p) => p.cotacao_id).filter((c): c is string => !!c))];
  const { data: respostas } = cotacoes.length
    ? await supabase
        .from("resposta_fornecedor")
        .select("cotacao_id, prazo_entrega_dias, respondido_em, cotacao_fornecedor(fornecedor_id, canal)")
        .in("cotacao_id", cotacoes)
    : { data: [] };

  for (const p of pedidos ?? []) {
    const f = p.fornecedor;
    if (!f) continue;
    const resposta = (respostas ?? []).find(
      (r) => r.cotacao_id === p.cotacao_id && r.cotacao_fornecedor?.fornecedor_id === p.fornecedor_id,
    );
    const codigo = codigoPedido(p.id);
    const texto = textoPedido({
      estabelecimento,
      fornecedor: f.nome,
      codigo,
      itens: p.item_pedido
        .map((i) => ({
          nome: i.produto?.nome ?? "Item",
          unidade: i.produto?.unidade ?? "",
          quantidade: Number(i.quantidade),
          preco: Number(i.preco_unitario),
        }))
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
      frete: Number(p.frete),
      prazoDias: resposta?.prazo_entrega_dias ?? f.prazo_entrega_dias ?? null,
      orcamentoEm: resposta?.respondido_em ?? null,
    });
    const assunto = `Pedido nº ${codigo}: ${estabelecimento}`;
    let whatsappUrl: string | null = null;
    if (f.whatsapp) {
      try {
        whatsappUrl = linkWhatsApp(f.whatsapp, texto);
      } catch {
        whatsappUrl = null;
      }
    }
    mapa.set(p.id, {
      pedidoId: p.id,
      codigo,
      fornecedor: f.nome,
      canal: canalDoPedido(resposta?.cotacao_fornecedor?.canal ?? null, f.canal_preferido, {
        whatsapp: whatsappUrl ? f.whatsapp : null,
        email: f.email,
      }),
      texto,
      assunto,
      whatsappUrl,
      email: f.email,
      mailtoUrl: f.email
        ? `mailto:${encodeURIComponent(f.email)}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(texto)}`
        : null,
    });
  }
  return mapa;
}
