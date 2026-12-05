"use client";

import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { BotaoEnviar, FormularioAcao } from "@/components/formulario";
import { Painel } from "@/components/pagina";
import { SeletorComBusca, type ItemSelecionavel } from "@/components/seletor-com-busca";
import { estiloBotao } from "@/components/ui/button";
import { Campo, Input, Opcao, Select } from "@/components/ui/campo";
import { paraCampo } from "@/lib/format/numero";
import { salvarFornecedor } from "./acoes";

type Canal = "link" | "email" | "whatsapp";

export type ValoresFornecedor = {
  id: string;
  nome: string;
  contato_nome: string | null;
  email: string | null;
  whatsapp: string | null;
  canal_preferido: Canal;
  prazo_entrega_dias: number | null;
  pedido_minimo: number | null;
  ativo: boolean;
  produtos: string[];
};

export function FormFornecedor({ fornecedor, produtos }: { fornecedor?: ValoresFornecedor; produtos: ItemSelecionavel[] }) {
  const [email, setEmail] = useState(fornecedor?.email ?? "");
  const [whatsapp, setWhatsapp] = useState(fornecedor?.whatsapp ?? "");
  const [canal, setCanal] = useState<Canal>(fornecedor?.canal_preferido ?? "whatsapp");
  const [ativo, setAtivo] = useState(fornecedor?.ativo ?? true);
  const [qtdProdutos, setQtdProdutos] = useState(fornecedor?.produtos.length ?? 0);

  const semContato = !email.trim() && !whatsapp.trim();
  const ativoSemProduto = ativo && qtdProdutos === 0;

  return (
    <FormularioAcao acao={salvarFornecedor} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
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

        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-deep-900">Contato para cotação</legend>
          <p className={semContato ? "text-sm font-medium text-amber-700" : "text-sm text-mist-600"}>
            Informe pelo menos um: e-mail ou WhatsApp.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="E-mail" htmlFor="email">
              <Input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required={!whatsapp.trim() || canal === "email"}
              />
            </Campo>
            <Campo rotulo="WhatsApp" htmlFor="whatsapp" dica="Com DDD, ex.: 11 91234-5678.">
              <Input
                id="whatsapp"
                name="whatsapp"
                type="tel"
                inputMode="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                required={!email.trim() || canal === "whatsapp"}
              />
            </Campo>
          </div>
          <Campo rotulo="Canal preferido para cotação" htmlFor="canal_preferido">
            <Select id="canal_preferido" name="canal_preferido" value={canal} onChange={(e) => setCanal(e.target.value as Canal)}>
              <option value="whatsapp">WhatsApp</option>
              <option value="email">E-mail</option>
              <option value="link">Somente link (copiar e enviar)</option>
            </Select>
          </Campo>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Prazo de entrega (dias)" htmlFor="prazo_entrega_dias" opcional>
            <Input id="prazo_entrega_dias" name="prazo_entrega_dias" inputMode="numeric" defaultValue={fornecedor?.prazo_entrega_dias ?? ""} />
          </Campo>
          <Campo rotulo="Pedido mínimo (R$)" htmlFor="pedido_minimo" opcional>
            <Input id="pedido_minimo" name="pedido_minimo" inputMode="decimal" defaultValue={paraCampo(fornecedor?.pedido_minimo)} />
          </Campo>
        </div>

        <Opcao
          name="ativo"
          checked={ativo}
          onChange={(e) => setAtivo(e.target.checked)}
          rotulo="Fornecedor ativo"
          descricao="Ativos aparecem nas cotações e precisam de pelo menos 1 produto associado."
        />
      </Painel>

      <div className="space-y-5">
        <Painel titulo="Produtos que fornece">
          {produtos.length === 0 ? (
            <p className="px-5 py-5 text-sm text-mist-600">
              Nenhum produto cadastrado ainda.{" "}
              <Link href="/produtos/novo" className="font-semibold text-flow-700 hover:underline">
                Cadastrar produto
              </Link>
            </p>
          ) : (
            <SeletorComBusca
              name="produtos"
              itens={produtos}
              selecionadosIniciais={fornecedor?.produtos}
              rotuloBusca="Buscar produto"
              aoMudar={setQtdProdutos}
            />
          )}
          {ativoSemProduto && (
            <p className="flex items-start gap-2 border-t border-mist-200 px-5 py-3 text-sm font-medium text-amber-700">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              Marque pelo menos 1 produto, ou desmarque &quot;Fornecedor ativo&quot;, para salvar.
            </p>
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
