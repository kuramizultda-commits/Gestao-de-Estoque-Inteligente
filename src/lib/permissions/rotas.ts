const exatas = ["/login", "/recuperar-senha", "/redefinir-senha", "/auth/callback"];

export function ehRotaPublica(caminho: string): boolean {
  return exatas.includes(caminho) || /^\/cotacao\/[^/]+$/.test(caminho);
}
