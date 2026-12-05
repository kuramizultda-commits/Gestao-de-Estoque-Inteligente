import { BellPlus } from "lucide-react";
import { BotaoEnviar, FormularioAcao } from "@/components/formulario";
import { Campo, Input } from "@/components/ui/campo";
import { paraCampo } from "@/lib/format/numero";
import { solicitarReposicao } from "./acoes";

/** Botão de um toque: pede reposição com a quantidade sugerida. */
export function BotaoPedirReposicao({ produtoId, sugerida }: { produtoId: string; sugerida: number }) {
  return (
    <FormularioAcao acao={solicitarReposicao}>
      <input type="hidden" name="produto" value={produtoId} />
      <input type="hidden" name="quantidade" value={paraCampo(sugerida)} />
      <BotaoEnviar variante="secundario" tamanho="pequeno" pendente="Enviando…">
        <BellPlus aria-hidden />
        Pedir reposição
      </BotaoEnviar>
    </FormularioAcao>
  );
}

/** Formulário completo, com quantidade e observação para o gestor. */
export function FormPedirReposicao({
  produtoId,
  unidade,
  sugerida,
}: {
  produtoId: string;
  unidade: string;
  sugerida: number;
}) {
  return (
    <FormularioAcao acao={solicitarReposicao} limparAoConcluir className="space-y-3">
      <input type="hidden" name="produto" value={produtoId} />
      <Campo rotulo={`Quantidade sugerida (${unidade})`} htmlFor={`qtd-${produtoId}`} opcional>
        <Input id={`qtd-${produtoId}`} name="quantidade" inputMode="decimal" defaultValue={paraCampo(sugerida)} />
      </Campo>
      <Campo rotulo="Observação" htmlFor={`obs-${produtoId}`} opcional>
        <Input id={`obs-${produtoId}`} name="observacao" placeholder="Ex.: acaba amanhã cedo" />
      </Campo>
      <BotaoEnviar className="w-full" pendente="Enviando…">
        <BellPlus aria-hidden />
        Pedir reposição
      </BotaoEnviar>
    </FormularioAcao>
  );
}
