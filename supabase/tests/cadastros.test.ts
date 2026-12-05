import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { como, criarBanco, id } from "./banco";

const LOJA = id(1);
const OUTRA = id(2);
const GESTOR = id(11);
const EQUIPE = id(12);
const GESTOR_OUTRA = id(21);
const FARINHA = id(101);
const ACUCAR = id(102);
const LEITE = id(103);
const MOINHO = id(301);

let db: PGlite;

const dados = (extra: Record<string, unknown> = {}) =>
  JSON.stringify({ nome: "Fornecedor teste", whatsapp: "11900000009", canal_preferido: "whatsapp", ...extra });

const salvar = (usuario: string, idFornecedor: string | null, json: string, produtos: string[]) =>
  como<{ salvar_fornecedor: string }>(
    db,
    usuario,
    "select public.salvar_fornecedor($1, $2, $3::jsonb, $4::uuid[]) as salvar_fornecedor",
    { params: [idFornecedor, LOJA, json, `{${produtos.join(",")}}`] },
  ).then((r) => r[0].salvar_fornecedor);

beforeAll(async () => {
  db = await criarBanco();
  await db.exec(`
    insert into auth.users (id) values ('${GESTOR}'), ('${EQUIPE}'), ('${GESTOR_OUTRA}');
    insert into public.estabelecimento (id, nome) values ('${LOJA}', 'Padaria'), ('${OUTRA}', 'Café');
    insert into public.usuario (id, estabelecimento_id, nome, perfil) values
      ('${GESTOR}', '${LOJA}', 'Gestor', 'gestor'),
      ('${EQUIPE}', '${LOJA}', 'Equipe', 'equipe'),
      ('${GESTOR_OUTRA}', '${OUTRA}', 'Gestor B', 'gestor');
    insert into public.produto (id, estabelecimento_id, nome, unidade, estoque_minimo) values
      ('${FARINHA}', '${LOJA}', 'Farinha', 'kg', 10),
      ('${ACUCAR}', '${LOJA}', 'Açúcar', 'kg', 5),
      ('${LEITE}', '${LOJA}', 'Leite', 'L', 6);
    insert into public.fornecedor (id, estabelecimento_id, nome, email, canal_preferido) values
      ('${MOINHO}', '${LOJA}', 'Moinho', 'vendas@moinho.example.com', 'email');
    insert into public.produto_fornecedor (estabelecimento_id, produto_id, fornecedor_id) values
      ('${LOJA}', '${FARINHA}', '${MOINHO}');
  `);
});

afterAll(async () => {
  await db.close();
});

describe("contato do fornecedor", () => {
  it("recusa fornecedor sem e-mail e sem WhatsApp", async () => {
    await expect(salvar(GESTOR, null, JSON.stringify({ nome: "Sem contato", canal_preferido: "link" }), [FARINHA]))
      .rejects.toThrow(/fornecedor_contato_obrigatorio/);
  });

  it("recusa canal e-mail sem e-mail cadastrado", async () => {
    await expect(salvar(GESTOR, null, dados({ canal_preferido: "email" }), [FARINHA]))
      .rejects.toThrow(/fornecedor_canal_com_contato/);
  });

  it("aceita só o WhatsApp, com canal somente link", async () => {
    const novo = await salvar(GESTOR, null, dados({ canal_preferido: "link" }), [ACUCAR]);
    expect(novo).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe("fornecedor ativo precisa de produto", () => {
  it("cadastra o fornecedor e os produtos juntos", async () => {
    const novo = await salvar(GESTOR, null, dados({ nome: "Laticínios" }), [LEITE, ACUCAR]);
    const vinculos = await db.query(`select count(*)::int as n from public.produto_fornecedor where fornecedor_id = '${novo}'`);
    expect(vinculos.rows[0]).toEqual({ n: 2 });
  });

  it("recusa fornecedor ativo sem nenhum produto", async () => {
    await expect(salvar(GESTOR, null, dados({ nome: "Vazio" }), [])).rejects.toThrow(/ativo sem produtos/);
  });

  it("aceita fornecedor inativo sem produtos", async () => {
    await expect(salvar(GESTOR, null, dados({ nome: "Pausado", ativo: false }), [])).resolves.toBeTruthy();
  });

  it("recusa tirar o último produto de um fornecedor ativo", async () => {
    await expect(
      como(db, GESTOR, `delete from public.produto_fornecedor where fornecedor_id = '${MOINHO}'`),
    ).rejects.toThrow(/"Moinho" ativo sem produtos/);
  });

  it("deixa tirar o último produto depois de desativar o fornecedor", async () => {
    await salvar(GESTOR, MOINHO, dados({ nome: "Moinho", ativo: false, email: "vendas@moinho.example.com" }), []);
    const vinculos = await db.query(`select count(*)::int as n from public.produto_fornecedor where fornecedor_id = '${MOINHO}'`);
    expect(vinculos.rows[0]).toEqual({ n: 0 });
  });

  it("equipe e gestor de outro estabelecimento não editam fornecedor", async () => {
    await expect(salvar(EQUIPE, null, dados(), [FARINHA])).rejects.toThrow();
    await expect(salvar(GESTOR_OUTRA, MOINHO, dados(), [FARINHA])).rejects.toThrow(/não encontrado/);
  });
});

describe("unidade e local do produto", () => {
  it("gestor muda a unidade enquanto o produto não foi usado", async () => {
    await como(db, GESTOR, `update public.produto set unidade = 'mL' where id = '${LEITE}'`);
    await como(db, GESTOR, `update public.produto set unidade = 'L' where id = '${LEITE}'`);
  });

  it("trava a unidade depois da primeira movimentação", async () => {
    await como(db, GESTOR, `insert into public.movimentacao (estabelecimento_id, produto_id, tipo, quantidade, motivo)
                            values ('${LOJA}', '${LEITE}', 'entrada', 12, 'Compra recebida')`);
    await expect(como(db, GESTOR, `update public.produto set unidade = 'mL' where id = '${LEITE}'`))
      .rejects.toThrow(/unidade não pode mudar/);
  });

  it("gestor define o local; a equipe não", async () => {
    await como(db, GESTOR, `update public.produto set local = 'Prateleira' where id = '${ACUCAR}'`);
    const linhas = await como<{ local: string }>(db, EQUIPE, `select local from public.produto where id = '${ACUCAR}'`);
    expect(linhas[0].local).toBe("Prateleira");
    const alteradas = await como(db, EQUIPE, `update public.produto set local = 'Estoque' where id = '${ACUCAR}' returning id`);
    expect(alteradas).toHaveLength(0);
  });
});
