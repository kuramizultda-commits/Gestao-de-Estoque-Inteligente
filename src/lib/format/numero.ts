/**
 * Lê número digitado no padrão brasileiro: "1.234,56", "4,1", "12".
 * Teclados numéricos de celular às vezes só oferecem ponto: "4.1" também vale.
 * Devolve null para vazio ou inválido.
 */
export function lerDecimal(texto: FormDataEntryValue | string | null | undefined): number | null {
  if (typeof texto !== "string") return null;
  let s = texto.trim().replace(/\s|R\$/g, "");
  if (!s) return null;

  if (s.includes(",")) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if ((s.match(/\./g) ?? []).length > 1) {
    s = s.replace(/\./g, "");
  }

  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Inteiro positivo ou null (prazos em dias, por exemplo). */
export function lerInteiro(texto: FormDataEntryValue | string | null | undefined): number | null {
  const n = lerDecimal(texto);
  return n === null || !Number.isInteger(n) ? null : n;
}

/** Valor para preencher input em formato brasileiro, sem separador de milhar. */
export function paraCampo(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return "";
  return String(valor).replace(".", ",");
}
