"use client";

import { Check, Copy, KeyRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BotaoEnviar, MensagemErro, ProvedorEnvio, useEnvio } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import { Campo, Input, Select } from "@/components/ui/campo";
import type { Resultado } from "@/lib/acoes";

type Criado = { nome: string; email: string; senha: string };
type Acao = (anterior: Resultado<Criado>, dados: FormData) => Promise<Resultado<Criado>>;

/** Cria acesso e mostra a senha provisória uma única vez. Serve ao gestor e à implantação. */
export function FormNovoAcesso({
  acao,
  campoEstabelecimento = false,
  textoBotao = "Criar acesso",
}: {
  acao: Acao;
  campoEstabelecimento?: boolean;
  textoBotao?: string;
}) {
  const { estado, pendente, aoEnviar } = useEnvio(acao);
  const [copiado, setCopiado] = useState(false);

  if (estado.ok && estado.dados) {
    const { email, senha } = estado.dados;
    return (
      <div className="space-y-3 p-4 sm:p-5">
        <p className="flex items-start gap-2 text-[0.95rem] text-deep-900">
          <KeyRound aria-hidden className="mt-0.5 size-5 shrink-0 text-flow-600" />
          <span>
            Acesso de <strong>{email}</strong> criado. Entregue a senha provisória pessoalmente; ela não aparece de
            novo.
          </span>
        </p>
        <p className="rounded-xl bg-mist-100 px-4 py-3 text-center font-mono text-xl tracking-wider text-deep-950 select-all">
          {senha}
        </p>
        <div className="flex gap-2">
          <Button
            variante="secundario"
            className="flex-1"
            onClick={async () => {
              await navigator.clipboard.writeText(`E-mail: ${email}\nSenha provisória: ${senha}`);
              setCopiado(true);
              toast.success("Dados de acesso copiados.");
            }}
          >
            {copiado ? <Check aria-hidden /> : <Copy aria-hidden />}
            Copiar
          </Button>
          <Button className="flex-1" onClick={() => window.location.reload()}>
            Concluir
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={aoEnviar} className="space-y-3 p-4 sm:p-5">
      <ProvedorEnvio pendente={pendente}>
        {campoEstabelecimento && (
          <Campo rotulo="Estabelecimento" htmlFor="estabelecimento">
            <Input id="estabelecimento" name="estabelecimento" required placeholder="Ex.: Padaria Pão Dourado" />
          </Campo>
        )}
        <Campo rotulo={campoEstabelecimento ? "Nome do gestor" : "Nome"} htmlFor="novo-nome">
          <Input id="novo-nome" name="nome" required autoComplete="off" />
        </Campo>
        <Campo rotulo="E-mail" htmlFor="novo-email">
          <Input id="novo-email" name="email" type="email" inputMode="email" required autoComplete="off" />
        </Campo>
        {!campoEstabelecimento && (
          <Campo rotulo="Perfil" htmlFor="novo-perfil" dica="Equipe não vê valores em reais nem aprova compras.">
            <Select id="novo-perfil" name="perfil" defaultValue="equipe">
              <option value="equipe">Equipe</option>
              <option value="gestor">Gestor</option>
            </Select>
          </Campo>
        )}
        {!estado.ok && <MensagemErro>{estado.erro}</MensagemErro>}
        <BotaoEnviar className="w-full" pendente="Criando…">
          {textoBotao}
        </BotaoEnviar>
      </ProvedorEnvio>
    </form>
  );
}
