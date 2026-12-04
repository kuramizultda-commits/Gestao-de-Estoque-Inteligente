const exatas = ["/login", "/recuperar-senha", "/redefinir-senha"];

export function ehRotaPublica(caminho: string): boolean {
  return exatas.includes(caminho) || /^\/cotacao\/[^/]+$/.test(caminho);
}
