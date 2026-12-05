"use client";

import { Check, Copy, Mail, MessageCircle, Send } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { BotaoEnviar, FormularioAcao } from "@/components/formulario";
import { Button, estiloBotao } from "@/components/ui/button";
import { enviarPedidoPorEmail, registrarEnvioPedido } from "./acoes";
import type { EnvioPedido } from "./dados";
import type { CanalEnvio } from "./mensagem";

const nomeCanal: Record<CanalEnvio, string> = { whatsapp: "WhatsApp", email: "e-mail", link: "mensagem copiada" };

/**
 * Depois da aprovação, o pedido volta ao fornecedor pelo mesmo canal da cotação:
 * WhatsApp abre a conversa com a mensagem pronta; e-mail sai pelo sistema (ou abre o e-mail do gestor).
 */
export function EnviarPedido({
  envio,
  emailAutomatico,
  situacao,
}: {
  envio: EnvioPedido;
  emailAutomatico: boolean;
  situacao: string | null;
}) {
  const [, iniciar] = useTransition();
  const [registrado, setRegistrado] = useState<CanalEnvio | null>(null);

  function registrar(canal: CanalEnvio) {
    setRegistrado(canal);
    iniciar(async () => {
      const dados = new FormData();
      dados.set("pedido", envio.pedidoId);
      dados.set("canal", canal);
      const r = await registrarEnvioPedido({ ok: true }, dados);
      if (!r.ok) toast.error(r.erro ?? "Não foi possível registrar o envio.");
    });
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(envio.texto);
      toast.success("Mensagem do pedido copiada.");
      registrar("link");
    } catch {
      toast.error("Não foi possível copiar. Abra a mensagem e copie manualmente.");
    }
  }

  const principal = envio.canal;
  const botaoWhatsApp = (destaque: boolean) =>
    envio.whatsappUrl && (
      <a
        href={envio.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => registrar("whatsapp")}
        className={estiloBotao({ tamanho: destaque ? "padrao" : "pequeno", variante: destaque ? "principal" : "secundario" })}
      >
        <MessageCircle aria-hidden />
        {destaque ? "Enviar pelo WhatsApp" : "WhatsApp"}
      </a>
    );
  const botaoEmail = (destaque: boolean) =>
    envio.email &&
    (emailAutomatico ? (
      <FormularioAcao acao={enviarPedidoPorEmail} confirmar={`Enviar o pedido por e-mail para ${envio.email}?`}>
        <input type="hidden" name="pedido" value={envio.pedidoId} />
        <BotaoEnviar tamanho={destaque ? "padrao" : "pequeno"} variante={destaque ? "principal" : "secundario"} pendente="Enviando…">
          <Mail aria-hidden />
          {destaque ? "Enviar por e-mail" : "E-mail"}
        </BotaoEnviar>
      </FormularioAcao>
    ) : (
      <a
        href={envio.mailtoUrl ?? undefined}
        onClick={() => registrar("email")}
        className={estiloBotao({ tamanho: destaque ? "padrao" : "pequeno", variante: destaque ? "principal" : "secundario" })}
      >
        <Mail aria-hidden />
        {destaque ? "Enviar por e-mail" : "E-mail"}
      </a>
    ));

  const textoSituacao = registrado
    ? `Envio registrado agora (${nomeCanal[registrado]}).`
    : situacao;

  return (
    <div className="border-t border-mist-200 px-4 py-3.5 sm:px-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-semibold text-deep-950">
            <Send aria-hidden className="size-4 text-flow-600" />
            Enviar pedido ao fornecedor
          </p>
          <p className="mt-0.5 text-sm text-mist-600">
            {principal === "link"
              ? "Fornecedor sem WhatsApp nem e-mail: copie a mensagem e envie por onde preferir."
              : `A cotação foi por ${nomeCanal[principal]}, então o pedido volta pelo mesmo canal.`}
          </p>
          {textoSituacao ? (
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-verde-700">
              <Check aria-hidden className="size-4" />
              {textoSituacao}
            </p>
          ) : (
            <p className="mt-1 text-sm font-medium text-amber-800">Ainda não enviado. O fornecedor só separa a mercadoria depois de receber o pedido.</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {principal === "whatsapp" && botaoWhatsApp(true)}
          {principal === "email" && botaoEmail(true)}
          {principal !== "whatsapp" && botaoWhatsApp(false)}
          {principal !== "email" && botaoEmail(false)}
          <Button tamanho="pequeno" variante={principal === "link" ? "principal" : "secundario"} onClick={copiar}>
            <Copy aria-hidden />
            Copiar mensagem
          </Button>
        </div>
      </div>
      <details className="mt-3 rounded-xl bg-mist-50 px-3 py-2 text-sm">
        <summary className="cursor-pointer py-1 font-medium text-deep-900">Ver a mensagem</summary>
        <pre className="mt-2 font-sans text-[0.9rem] whitespace-pre-wrap text-mist-800">{envio.texto}</pre>
      </details>
    </div>
  );
}
