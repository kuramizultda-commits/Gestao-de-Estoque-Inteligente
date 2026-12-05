/** Unidades de contagem oferecidas na lista do cadastro de produto. */
export const UNIDADES = [
  { valor: "un", rotulo: "un · unidade" },
  { valor: "kg", rotulo: "kg · quilo" },
  { valor: "g", rotulo: "g · grama" },
  { valor: "L", rotulo: "L · litro" },
  { valor: "mL", rotulo: "mL · mililitro" },
  { valor: "dúzia", rotulo: "dúzia" },
  { valor: "pacote", rotulo: "pacote" },
  { valor: "cx", rotulo: "cx · caixa" },
  { valor: "fardo", rotulo: "fardo" },
  { valor: "saco", rotulo: "saco" },
  { valor: "lata", rotulo: "lata" },
  { valor: "garrafa", rotulo: "garrafa" },
  { valor: "bandeja", rotulo: "bandeja" },
] as const;

export const VALORES_UNIDADE: readonly string[] = UNIDADES.map((u) => u.valor);

/** A lista, mais a unidade atual do produto se ela vier de antes da lista (ex.: "pct"). */
export function opcoesUnidade(atual?: string | null) {
  const lista: { valor: string; rotulo: string }[] = [...UNIDADES];
  if (atual && !VALORES_UNIDADE.includes(atual)) lista.push({ valor: atual, rotulo: atual });
  return lista;
}
