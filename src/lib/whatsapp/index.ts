/** Fase 1: link de conversa, sem API e sem custo (RF13). */
export function linkWhatsApp(telefone: string, mensagem: string): string {
  const digitos = telefone.replace(/\D/g, "");
  // 10 ou 11 dígitos: número brasileiro com DDD, sem o código do país.
  const completo = digitos.length === 10 || digitos.length === 11 ? `55${digitos}` : digitos;
  if (!/^55\d{10,11}$/.test(completo)) throw new Error("Telefone inválido: informe DDD e número.");
  return `https://wa.me/${completo}?text=${encodeURIComponent(mensagem)}`;
}
