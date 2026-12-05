import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const raiz = join(process.cwd(), "supabase");

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const LOJA_A = id(1);
const LOJA_B = id(2);
const GESTOR_A = id(11);
const EQUIPE_A = id(12);
const GESTOR_B = id(21);
const SUPORTE = id(99);
const FARINHA_A = id(101);
const FARINHA_B = id(201);
const FORNECEDOR_A = id(301);
const PEDIDO_A = id(401);
const CATEGORIA_B = id(501);

let db: PGlite;

/** Executa uma consulta como um usuário logado, do mesmo jeito que a API do Supabase faria. */
async function como<T = Record<string, unknown>>(
  usuario: string | null,
  sql: string,
  aal: "aal1" | "aal2" = "aal1",
): Promise<T[]> {
  return db.transaction(async (tx) => {
    const claims = usuario ? JSON.stringify({ sub: usuario, aal }) : "";
    await tx.query("select set_config('request.jwt.claims', $1, true)", [claims]);
    await tx.exec(`set local role ${usuario ? "authenticated" : "anon"}`);
    return (await tx.query<T>(sql)).rows;
  });
}

const saldo = async (produto: string) =>
  Number(
    (await db.query<{ estoque_atual: string }>(
      `select estoque_atual from public.produto where id = '${produto}'`,
    )).rows[0].estoque_atual,
  );

const movimentar = (usuario: string, loja: string, produto: string, tipo: string, qtd: number) =>
  como(
    usuario,
    `insert into public.movimentacao (estabelecimento_id, produto_id, tipo, quantidade, motivo)
     values ('${loja}', '${produto}', '${tipo}', ${qtd}, 'teste')`,
  );

beforeAll(async () => {
  db = new PGlite();
  await db.exec(readFileSync(join(raiz, "tests", "ambiente-supabase.sql"), "utf8"));
  const pasta = join(raiz, "migrations");
  for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(join(pasta, arquivo), "utf8"));
  }
  await db.exec(`
    insert into auth.users (id) values
      ('${GESTOR_A}'), ('${EQUIPE_A}'), ('${GESTOR_B}'), ('${SUPORTE}');
    insert into public.estabelecimento (id, nome) values
      ('${LOJA_A}', 'Padaria A'), ('${LOJA_B}', 'Café B');
    insert into public.usuario (id, estabelecimento_id, nome, perfil) values
      ('${GESTOR_A}', '${LOJA_A}', 'Gestor A', 'gestor'),
      ('${EQUIPE_A}', '${LOJA_A}', 'Equipe A', 'equipe'),
      ('${GESTOR_B}', '${LOJA_B}', 'Gestor B', 'gestor');
    insert into public.suporte_plataforma (usuario_id, nome) values ('${SUPORTE}', 'Dev');
    insert into public.categoria (id, estabelecimento_id, nome) values
      ('${CATEGORIA_B}', '${LOJA_B}', 'Secos');
    insert into public.produto (id, estabelecimento_id, nome, unidade, estoque_minimo) values
      ('${FARINHA_A}', '${LOJA_A}', 'Farinha', 'kg', 10),
      ('${FARINHA_B}', '${LOJA_B}', 'Farinha', 'kg', 5);
    insert into public.produto_custo (produto_id, estabelecimento_id, custo_unitario) values
      ('${FARINHA_A}', '${LOJA_A}', 4.50);
    insert into public.fornecedor (id, estabelecimento_id, nome, email) values
      ('${FORNECEDOR_A}', '${LOJA_A}', 'Moinho', 'vendas@moinho.example.com');
    insert into public.produto_fornecedor (estabelecimento_id, produto_id, fornecedor_id) values
      ('${LOJA_A}', '${FARINHA_A}', '${FORNECEDOR_A}');
    insert into public.preco_pago
      (estabelecimento_id, produto_id, fornecedor_id, quantidade, preco_unitario) values
      ('${LOJA_A}', '${FARINHA_A}', '${FORNECEDOR_A}', 12, 4.50);
    insert into public.pedido (id, estabelecimento_id, fornecedor_id, criado_por) values
      ('${PEDIDO_A}', '${LOJA_A}', '${FORNECEDOR_A}', '${GESTOR_A}');
    insert into public.item_pedido
      (estabelecimento_id, pedido_id, produto_id, quantidade, preco_unitario) values
      ('${LOJA_A}', '${PEDIDO_A}', '${FARINHA_A}', 25, 4.20);
  `);
  await movimentar(GESTOR_A, LOJA_A, FARINHA_A, "entrada", 12);
});

afterAll(async () => {
  await db.close();
});

describe("estrutura", () => {
  it("toda tabela pública tem RLS ligada", async () => {
    const { rows } = await db.query(
      `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`,
    );
    expect(rows).toEqual([]);
  });

  it("visitante sem login não lê nada", async () => {
    await expect(como(null, "select * from public.produto")).rejects.toThrow(/permission denied/);
    await expect(
      como(null, `select public.criar_estabelecimento('x')`),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("isolamento entre estabelecimentos (RNF06)", () => {
  it("cada gestor vê só os próprios produtos", async () => {
    const rows = await como<{ id: string }>(GESTOR_A, "select id from public.produto");
    expect(rows.map((r) => r.id)).toEqual([FARINHA_A]);
  });

  it("não movimenta produto de outro cliente", async () => {
    await expect(movimentar(GESTOR_A, LOJA_B, FARINHA_B, "entrada", 1)).rejects.toThrow(/Sem acesso/);
    await expect(movimentar(GESTOR_A, LOJA_A, FARINHA_B, "entrada", 1)).rejects.toThrow(
      /Produto não encontrado/,
    );
  });

  it("não aponta um produto para a categoria de outro cliente", async () => {
    await expect(
      como(GESTOR_A, `update public.produto set categoria_id = '${CATEGORIA_B}' where id = '${FARINHA_A}'`),
    ).rejects.toThrow(/foreign key/);
  });
});

describe("perfil Equipe (RF22)", () => {
  it.each(["produto_custo", "fornecedor", "preco_pago", "movimentacao", "log_auditoria", "pedido"])(
    "não enxerga %s",
    async (tabela) => {
      expect(await como(GESTOR_A, `select * from public.${tabela}`)).not.toEqual([]);
      expect(await como(EQUIPE_A, `select * from public.${tabela}`)).toEqual([]);
    },
  );

  it("não cadastra produto", async () => {
    await expect(
      como(EQUIPE_A, `insert into public.produto (estabelecimento_id, nome, unidade)
                      values ('${LOJA_A}', 'Sal', 'kg')`),
    ).rejects.toThrow(/row-level security/);
  });

  it("registra saída, o saldo cai e o alerta aparece (RF08, RF11)", async () => {
    expect(await como(EQUIPE_A, "select * from public.produto_em_alerta")).toEqual([]);
    await movimentar(EQUIPE_A, LOJA_A, FARINHA_A, "saida", 3);
    expect(await saldo(FARINHA_A)).toBe(9);
    expect(await como(EQUIPE_A, "select * from public.produto_em_alerta")).toHaveLength(1);
  });

  it("pede reposição, mas não resolve o pedido", async () => {
    await como(EQUIPE_A, `insert into public.solicitacao_reposicao (estabelecimento_id, produto_id)
                          values ('${LOJA_A}', '${FARINHA_A}')`);
    await como(EQUIPE_A, "update public.solicitacao_reposicao set status = 'atendida'");
    const rows = await como<{ status: string }>(EQUIPE_A, "select status from public.solicitacao_reposicao");
    expect(rows).toEqual([{ status: "aberta" }]);
  });
});

describe("estoque e histórico", () => {
  it("o saldo não pode ser editado diretamente", async () => {
    await expect(como(GESTOR_A, "update public.produto set estoque_atual = 999")).rejects.toThrow(
      /permission denied/,
    );
  });

  it("recusa saída maior que o saldo", async () => {
    await expect(movimentar(EQUIPE_A, LOJA_A, FARINHA_A, "saida", 1000)).rejects.toThrow(
      /Estoque insuficiente/,
    );
  });

  it("contagem vira ajuste (RF03)", async () => {
    await como(EQUIPE_A, `select public.registrar_contagem('${FARINHA_A}', 7.5)`);
    expect(await saldo(FARINHA_A)).toBe(7.5);
  });

  it("ninguém edita nem apaga o histórico (RF09)", async () => {
    await expect(como(GESTOR_A, "delete from public.movimentacao")).rejects.toThrow(/permission denied/);
    // Nem o dono do banco: o trigger barra.
    await expect(db.query("update public.movimentacao set motivo = 'x'")).rejects.toThrow(/somente de inserção/);
    await expect(db.query("delete from public.log_auditoria")).rejects.toThrow(/somente de inserção/);
    await expect(db.query("truncate public.preco_pago")).rejects.toThrow(/somente de inserção/);
  });
});

describe("aprovação de pedido (RF16)", () => {
  const aprovar = (usuario: string) =>
    como(usuario, `insert into public.aprovacao (estabelecimento_id, pedido_id, decisao)
                   values ('${LOJA_A}', '${PEDIDO_A}', 'aprovado')`);

  it("equipe e gestor de outro cliente não aprovam", async () => {
    await expect(aprovar(EQUIPE_A)).rejects.toThrow(/Somente o gestor/);
    await expect(aprovar(GESTOR_B)).rejects.toThrow(/Somente o gestor/);
  });

  it("gestor aprova e os itens ficam congelados", async () => {
    await aprovar(GESTOR_A);
    const rows = await como<{ status: string }>(GESTOR_A, "select status from public.pedido");
    expect(rows).toEqual([{ status: "aprovado" }]);
    await expect(como(GESTOR_A, "update public.item_pedido set preco_unitario = 1")).rejects.toThrow(
      /Pedido já decidido/,
    );
  });
});

describe("link do fornecedor (RF14)", () => {
  afterAll(async () => {
    const { rows } = await db.query(
      "select 1 from public.log_auditoria where tabela = 'cotacao_fornecedor' and depois ? 'token_hash'",
    );
    expect(rows).toEqual([]);
  });

  it("vence em 7 dias e o prazo não pode ser estendido pela API", async () => {
    const cotacao = id(601);
    await como(GESTOR_A, `insert into public.cotacao (id, estabelecimento_id) values ('${cotacao}', '${LOJA_A}')`);
    await como(GESTOR_A, `insert into public.cotacao_fornecedor
      (estabelecimento_id, cotacao_id, fornecedor_id, token_hash)
      values ('${LOJA_A}', '${cotacao}', '${FORNECEDOR_A}', '${"a".repeat(64)}')`);
    const [linha] = await como<{ dias: number }>(
      GESTOR_A,
      "select extract(epoch from expira_em - criado_em)::int / 86400 as dias from public.cotacao_fornecedor",
    );
    expect(linha.dias).toBe(7);
    await expect(
      como(GESTOR_A, "update public.cotacao_fornecedor set expira_em = now() + interval '1 year'"),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("suporte da plataforma", () => {
  const produtos = (aal: "aal1" | "aal2" = "aal2") =>
    como<{ id: string }>(SUPORTE, "select id from public.produto", aal);

  it("sem sessão aberta não vê dados de clientes, só a lista deles", async () => {
    expect(await produtos()).toEqual([]);
    expect(await como(SUPORTE, "select id from public.estabelecimento", "aal2")).toHaveLength(2);
  });

  it("exige segundo fator", async () => {
    await expect(
      como(SUPORTE, `select public.iniciar_sessao_suporte('${LOJA_A}', 'ajuste de cadastro')`, "aal1"),
    ).rejects.toThrow(/segundo fator/);
  });

  it("usuário comum não abre sessão de suporte", async () => {
    await expect(
      como(GESTOR_B, `select public.iniciar_sessao_suporte('${LOJA_A}', 'curiosidade')`, "aal2"),
    ).rejects.toThrow(/restrito ao suporte/);
  });

  it("com sessão acessa só aquele cliente, não aprova, e o gestor fica sabendo", async () => {
    const [{ sessao }] = await como<{ sessao: string }>(
      SUPORTE,
      `select public.iniciar_sessao_suporte('${LOJA_A}', 'ajuste de cadastro') as sessao`,
      "aal2",
    );
    expect((await produtos()).map((r) => r.id)).toEqual([FARINHA_A]);
    expect(await produtos("aal1")).toEqual([]);
    await expect(
      como(SUPORTE, `insert into public.aprovacao (estabelecimento_id, pedido_id, decisao)
                     values ('${LOJA_A}', '${PEDIDO_A}', 'aprovado')`, "aal2"),
    ).rejects.toThrow(/Somente o gestor/);
    expect(
      await como(GESTOR_A, "select motivo from public.sessao_suporte"),
    ).toEqual([{ motivo: "ajuste de cadastro" }]);

    await como(
      SUPORTE,
      `insert into public.preco_pago (estabelecimento_id, produto_id, fornecedor_id, quantidade, preco_unitario)
       values ('${LOJA_A}', '${FARINHA_A}', '${FORNECEDOR_A}', 1, 4)`,
      "aal2",
    );
    expect(
      await como(
        GESTOR_A,
        "select autor_id from public.log_auditoria where tabela = 'preco_pago' and via_suporte",
      ),
    ).toEqual([{ autor_id: SUPORTE }]);

    await como(SUPORTE, `select public.encerrar_sessao_suporte('${sessao}')`, "aal2");
    expect(await produtos()).toEqual([]);
  });
});

describe("usuário desativado (RF23)", () => {
  it("o gestor não desativa a si mesmo", async () => {
    await expect(
      como(GESTOR_A, `update public.usuario set ativo = false where id = '${GESTOR_A}'`),
    ).rejects.toThrow(/próprio perfil/);
  });

  it("perde o acesso imediatamente", async () => {
    await como(GESTOR_A, `update public.usuario set ativo = false where id = '${EQUIPE_A}'`);
    expect(await como(EQUIPE_A, "select * from public.produto")).toEqual([]);
  });
});
