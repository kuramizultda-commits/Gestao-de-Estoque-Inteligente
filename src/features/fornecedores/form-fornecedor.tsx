import Link from "next/link";
import { BotaoEnviar, FormularioAcao } from "@/components/formulario";
import { Painel } from "@/components/pagina";
import { estiloBotao } from "@/components/ui/button";
import { Campo, Input, Opcao, Select } from "@/components/ui/campo";
import { paraCampo } from "@/lib/format/numero";
import { salvarFornecedor } from "./acoes";

export type ValoresFornecedor = {
  id: string;
  nome: string;
  contato_nome: string | null;
  email: string | null;
  whatsapp: string | null;
  canal_preferido: "link" | "email" | "whatsapp";
  prazo_entrega_dias: number | null;
  pedido_minimo: number | null;
  ativo: boolean;
  produtos: string[];
};

export function FormFornecedor({
  fornecedor,
  produtos,
}: {
  fornecedor?: ValoresFornecedor;
  produtos: { id: string; nome: string; categoria: string | null }[];
}) {
  return (
    <FormularioAcao acao={salvarFornecedor} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      {fornecedor && <input type="hidden" name="id" value={fornecedor.id} />}
      <Painel className="space-y-4 p-4 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Nome" htmlFor="nome">
            <Input id="nome" name="nome" defaultValue={fornecedor?.nome} required placeholder="Ex.: Moinho Bom Grão" />
          </Campo>
          <Campo rotulo="Pessoa de contato" htmlFor="contato_nome" opcional>
            <Input id="contato_nome" name="contato_nome" defaultValue={fornecedor?.contato_nome ?? ""} />
          </Campo>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="E-mail" htmlFor="email" opcional>
            <Input id="email" name="email" type="email" inputMode="email" defaultValue={fornecedor?.email ?? ""} />
          </Campo>
          <Campo rotulo="WhatsApp" htmlFor="whatsapp" opcional dica="Com DDD, ex.: 11 91234-5678.">
            <Input id="whatsapp" name="whatsapp" type="tel" inputMode="tel" defaultValue={fornecedor?.whatsapp ?? ""} />
          </Campo>
        </div>
        <Campo rotulo="Canal preferido para cotação" htmlFor="canal_preferido">
          <Select id="canal_preferido" name="canal_preferido" defaultValue={fornecedor?.canal_preferido ?? "whatsapp"}>
            <option value="whatsapp">WhatsApp</option>
            <option value="email">E-mail</option>
            <option value="link">Somente link (copiar e enviar)</option>
          </Select>
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Prazo de entrega (dias)" htmlFor="prazo_entrega_dias" opcional>
            <Input id="prazo_entrega_dias" name="prazo_entrega_dias" inputMode="numeric" defaultValue={fornecedor?.prazo_entrega_dias ?? ""} />
          </Campo>
          <Campo rotulo="Pedido mínimo (R$)" htmlFor="pedido_minimo" opcional>
            <Input id="pedido_minimo" name="pedido_minimo" inputMode="decimal" defaultValue={paraCampo(fornecedor?.pedido_minimo)} />
          </Campo>
        </div>
        {fornecedor && <Opcao name="ativo" defaultChecked={fornecedor.ativo} rotulo="Fornecedor ativo" descricao="Inativos não aparecem em novas cotações." />}
      </Painel>

      <div className="space-y-5">
        <Painel titulo="Produtos que fornece">
          {produtos.length === 0 ? (
            <p className="px-5 py-5 text-sm text-mist-600">Nenhum produto cadastrado ainda.</p>
          ) : (
            <div className="max-h-96 overflow-y-auto p-2">
              {produtos.map((p) => (
                <Opcao
                  key={p.id}
                  name="produtos"
                  value={p.id}
                  defaultChecked={fornecedor?.produtos.includes(p.id)}
                  rotulo={p.nome}
                  descricao={p.categoria ?? undefined}
                />
              ))}
            </div>
          )}
        </Painel>
        <div className="flex gap-2">
          <Link href="/fornecedores" className={estiloBotao({ variante: "secundario", className: "flex-1" })}>
            Cancelar
          </Link>
          <BotaoEnviar className="flex-1">{fornecedor ? "Salvar" : "Cadastrar"}</BotaoEnviar>
        </div>
      </div>
    </FormularioAcao>
  );
}
