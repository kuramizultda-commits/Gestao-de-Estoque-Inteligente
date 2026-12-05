/**
 * Tabela "Perfis e permissões" da documentação. Serve para montar a interface;
 * a garantia real está nas políticas RLS (supabase/migrations).
 */
export type Perfil = "gestor" | "equipe" | "fornecedor";

const permissoes = {
  "estoque.consultar": ["gestor", "equipe"],
  "estoque.movimentar": ["gestor", "equipe"],
  "valores.ver": ["gestor"],
  "cadastros.gerenciar": ["gestor"],
  "reposicao.solicitar": ["gestor", "equipe"],
  "cotacao.gerenciar": ["gestor"],
  "pedido.aprovar": ["gestor"],
  "historico.ver": ["gestor"],
  "usuarios.gerenciar": ["gestor"],
  "cotacao.responder": ["fornecedor"],
} as const satisfies Record<string, readonly Perfil[]>;

export type Acao = keyof typeof permissoes;

export function pode(perfil: Perfil, acao: Acao): boolean {
  return (permissoes[acao] as readonly Perfil[]).includes(perfil);
}
