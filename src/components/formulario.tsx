"use client";

import { CircleAlert, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createContext,
  useActionState,
  useContext,
  useRef,
  useTransition,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Resultado } from "@/lib/acoes";
import { cn } from "@/lib/utils";

const ContextoEnvio = createContext(false);

/**
 * Envia um formulário para uma Server Action sem o reset automático do React 19:
 * se a ação devolver erro, o que a pessoa digitou continua no formulário.
 * `depois` roda logo que a ação termina, mesmo que o formulário saia da tela.
 */
export function useEnvio<T = unknown>(
  acao: (anterior: Resultado<T>, dados: FormData) => Promise<Resultado<T>>,
  depois?: (resultado: Resultado<T>) => void,
) {
  const [estado, executar, pendente] = useActionState<Resultado<T>, FormData>(
    async (anterior, dados) => {
      const resultado = await acao(anterior, dados);
      depois?.(resultado);
      return resultado;
    },
    { ok: true },
  );
  const [, iniciar] = useTransition();

  function aoEnviar(evento: FormEvent<HTMLFormElement>, confirmar?: string) {
    evento.preventDefault();
    if (confirmar && !window.confirm(confirmar)) return;
    const submissor = (evento.nativeEvent as SubmitEvent).submitter;
    const dados = new FormData(evento.currentTarget, submissor);
    iniciar(() => executar(dados));
  }

  return { estado, pendente, aoEnviar };
}

/** Provê o estado "enviando" para os BotaoEnviar de um formulário com useEnvio. */
export function ProvedorEnvio({ pendente, children }: { pendente: boolean; children: ReactNode }) {
  return <ContextoEnvio.Provider value={pendente}>{children}</ContextoEnvio.Provider>;
}

type Acao = (anterior: Resultado<unknown>, dados: FormData) => Promise<Resultado<unknown>>;

/** Formulário padrão: erro aparece no próprio formulário; sucesso vira aviso (toast). */
export function FormularioAcao({
  acao,
  children,
  className,
  limparAoConcluir = false,
  irPara,
  confirmar,
  ...props
}: Omit<ComponentProps<"form">, "action" | "onSubmit"> & {
  acao: Acao;
  children: ReactNode;
  limparAoConcluir?: boolean;
  irPara?: string;
  confirmar?: string;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const { estado, pendente, aoEnviar } = useEnvio(acao, (r) => {
    if (!r.ok) return;
    if (r.mensagem) toast.success(r.mensagem);
    if (limparAoConcluir) ref.current?.reset();
    if (irPara) router.push(irPara);
  });

  return (
    <form ref={ref} onSubmit={(e) => aoEnviar(e, confirmar)} className={className} {...props}>
      <ProvedorEnvio pendente={pendente}>{children}</ProvedorEnvio>
      {!estado.ok && <MensagemErro className="mt-3">{estado.erro}</MensagemErro>}
    </form>
  );
}

export function MensagemErro({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      role="alert"
      className={cn("flex items-start gap-2 rounded-xl bg-pink-50 px-3 py-2.5 text-sm text-pink-700", className)}
    >
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function BotaoEnviar({
  children,
  pendente = "Salvando…",
  disabled,
  ...props
}: ComponentProps<typeof Button> & { pendente?: string }) {
  const { pending } = useFormStatus();
  const enviando = useContext(ContextoEnvio) || pending;
  return (
    <Button type="submit" {...props} disabled={enviando || disabled} aria-busy={enviando}>
      {enviando ? (
        <>
          <LoaderCircle aria-hidden className="animate-spin" />
          {pendente}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
