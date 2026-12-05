const exatas = ["/login", "/recuperar-senha", "/redefinir-senha", "/auth/callback", "/offline"];

export function ehRotaPublica(caminho: string): boolean {
  return exatas.includes(caminho) || /^\/cotacao\/[^/]+$/.test(caminho);
}
