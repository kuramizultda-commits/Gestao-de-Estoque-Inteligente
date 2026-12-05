import Link from "next/link";
import { BotaoEnviar, FormularioAcao } from "@/components/formulario";
import { Painel } from "@/components/pagina";
import { estiloBotao } from "@/components/ui/button";
import { Campo, Input, Opcao, Select } from "@/components/ui/campo";
import { paraCampo } from "@/lib/format/numero";
import { salvarProduto } from "./acoes";

const unidades = ["un", "kg", "g", "L", "mL", "cx", "pct", "dz", "fardo", "lata", "saco"];

export type ValoresProduto = {
  id: string;
  nome: string;
  unidade: string;
  estoqueMinimo: number;
  categoriaId: string | null;
  custo: number | null;
  ativo: boolean;
  fornecedores: string[];
};

export function FormProduto({
  produto,
  categorias,
  fornecedores,
}: {
  produto?: ValoresProduto;
  categorias: { id: string; nome: string }[];
  fornecedores: { id: string; nome: string }[];
}) {
  const novo = !produto;
  return (
    <FormularioAcao acao={salvarProduto} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      {produto && <input type="hidden" name="id" value={produto.id} />}
      <Painel className="space-y-4 p-4 sm:p-6">
        <Campo rotulo="Nome" htmlFor="nome">
          <Input id="nome" name="nome" defaultValue={produto?.nome} required placeholder="Ex.: Farinha de trigo tipo 1" />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Unidade" htmlFor="unidade" dica="Como o item é contado no estoque.">
            <Input id="unidade" name="unidade" list="unidades" defaultValue={produto?.unidade ?? "un"} required />
            <datalist id="unidades">
              {unidades.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
          </Campo>
          <Campo rotulo="Estoque mínimo" htmlFor="estoque_minimo" dica="Abaixo disso o sistema avisa.">
            <Input id="estoque_minimo" name="estoque_minimo" inputMode="decimal" defaultValue={paraCampo(produto?.estoqueMinimo ?? 0)} required />
          </Campo>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Categoria" htmlFor="categoria">
            <Select id="categoria" name="categoria" defaultValue={produto?.categoriaId ?? ""}>
              <option value="">Sem categoria</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </Select>
          </Campo>
          <Campo rotulo="Nova categoria" htmlFor="nova_categoria" opcional dica="Preencha para criar e usar uma categoria nova.">
            <Input id="nova_categoria" name="nova_categoria" placeholder="Ex.: Laticínios" />
          </Campo>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Custo unitário (R$)" htmlFor="custo" opcional dica="Atualizado sozinho a cada compra recebida.">
            <Input id="custo" name="custo" inputMode="decimal" defaultValue={paraCampo(produto?.custo)} placeholder="0,00" />
          </Campo>
          {novo && (
            <Campo rotulo="Estoque inicial" htmlFor="estoque_inicial" opcional dica="Lançado como entrada no histórico.">
              <Input id="estoque_inicial" name="estoque_inicial" inputMode="decimal" placeholder="0" />
            </Campo>
          )}
        </div>
        {produto && (
          <Opcao name="ativo" defaultChecked={produto.ativo} rotulo="Produto ativo" descricao="Inativos somem do estoque e dos alertas, mas o histórico fica." />
        )}
      </Painel>

      <div className="space-y-5">
        <Painel titulo="Fornecedores deste produto">
          {fornecedores.length === 0 ? (
            <p className="px-5 py-5 text-sm text-mist-600">
              Nenhum fornecedor cadastrado.{" "}
              <Link href="/fornecedores/novo" className="font-semibold text-flow-700 hover:underline">
                Cadastrar
              </Link>
            </p>
          ) : (
            <div className="p-2">
              {fornecedores.map((f) => (
                <Opcao key={f.id} name="fornecedores" value={f.id} defaultChecked={produto?.fornecedores.includes(f.id)} rotulo={f.nome} />
              ))}
            </div>
          )}
          <p className="border-t border-mist-200 px-5 py-3 text-sm text-mist-600">Usados para sugerir quem cotar.</p>
        </Painel>
        <div className="flex gap-2">
          <Link href="/produtos" className={estiloBotao({ variante: "secundario", className: "flex-1" })}>
            Cancelar
          </Link>
          <BotaoEnviar className="flex-1">{novo ? "Cadastrar" : "Salvar"}</BotaoEnviar>
        </div>
      </div>
    </FormularioAcao>
  );
}
