"use client";

import { Check, Copy, Mail, MessageCircle, TriangleAlert } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { BotaoEnviar, FormularioAcao } from "@/components/formulario";
import { Button, estiloBotao } from "@/components/ui/button";
import { enviarEmailCotacao, marcarEnviado, type LinkFornecedor } from "./acoes";

/** Links mostrados uma única vez: o banco guarda só o hash do token. */
export function LinksFornecedores({ links }: { links: LinkFornecedor[] }) {
  return (
    <div>
      <p className="flex items-start gap-2 border-b border-mist-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:px-5">
        <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
        Os links aparecem só agora. Envie antes de sair desta tela. Se algum se perder, gere um novo na cotação.
      </p>
      <ul className="divide-y divide-mist-200">
        {links.map((l) => (
          <LinhaLink key={l.cotacaoFornecedorId} link={l} />
        ))}
      </ul>
    </div>
  );
}

export function LinhaLink({ link }: { link: LinkFornecedor }) {
  const [copiado, setCopiado] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [, iniciar] = useTransition();

  function registrarEnvio(canal: "link" | "whatsapp") {
    setEnviado(true);
    iniciar(async () => {
      const dados = new FormData();
      dados.set("cotacao_fornecedor", link.cotacaoFornecedorId);
      dados.set("canal", canal);
      await marcarEnviado({ ok: true }, dados);
    });
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopiado(true);
      toast.success(`Link de ${link.fornecedor} copiado.`);
      registrarEnvio("link");
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      toast.error("Não foi possível copiar. Selecione o link e copie manualmente.");
    }
  }

  return (
    <li className="px-4 py-4 sm:px-5">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-deep-950">{link.fornecedor}</p>
        {enviado && (
          <span className="inline-flex items-center gap-1 text-sm font-medium text-verde-700">
            <Check aria-hidden className="size-4" />
            Enviado
          </span>
        )}
      </div>
      <input
        readOnly
        value={link.url}
        aria-label={`Link de ${link.fornecedor}`}
        onFocus={(e) => e.currentTarget.select()}
        className="mt-2 block min-h-11 w-full truncate rounded-xl border border-mist-200 bg-mist-50 px-3 font-mono text-xs text-mist-700"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        {link.whatsapp && (
          <a
            href={link.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => registrarEnvio("whatsapp")}
            className={estiloBotao({ tamanho: "pequeno", variante: link.canal === "whatsapp" ? "principal" : "secundario" })}
          >
            <MessageCircle aria-hidden />
            WhatsApp
          </a>
        )}
        {link.email && (
          <FormularioAcao acao={enviarEmailCotacao}>
            <input type="hidden" name="cotacao_fornecedor" value={link.cotacaoFornecedorId} />
            <input type="hidden" name="url" value={link.url} />
            <BotaoEnviar tamanho="pequeno" variante={link.canal === "email" ? "principal" : "secundario"} pendente="Enviando…">
              <Mail aria-hidden />
              E-mail
            </BotaoEnviar>
          </FormularioAcao>
        )}
        <Button tamanho="pequeno" variante="secundario" onClick={copiar}>
          {copiado ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copiado ? "Copiado" : "Copiar link"}
        </Button>
      </div>
    </li>
  );
}
