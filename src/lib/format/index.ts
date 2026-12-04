// RNF10: valores em reais e datas no formato brasileiro.
const FUSO = "America/Sao_Paulo";

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const quantidade = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });
const data = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", year: "numeric" });
const dataHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
});

export const formatarMoeda = (valor: number) => moeda.format(valor);
export const formatarQuantidade = (valor: number, unidade: string) => `${quantidade.format(valor)} ${unidade}`;
export const formatarData = (valor: string | Date) => data.format(new Date(valor));
export const formatarDataHora = (valor: string | Date) => dataHora.format(new Date(valor));
