import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { como, criarBanco, id } from "./banco";

const LOJA = id(1);
const OUTRA = id(2);
const GESTOR = id(11);
const EQUIPE = id(12);
const GESTOR_OUTRA = id(21);
const FARINHA = id(101);
const MOINHO = id(301);
const COTACAO = id(401);
const PEDIDO = id(501);
const PEDIDO_PENDENTE = id(502);

let db: PGlite;
const sql = <T = Record<string, unknown>>(texto: string) => db.query<T>(texto).then((r) => r.rows);

beforeAll(async () => {
  db = await criarBanco();
  await db.exec(`
    insert into auth.users (id) values ('${GESTOR}'), ('${EQUIPE}'), ('${GESTOR_OUTRA}');
    insert into public.estabelecimento (id, nome) values ('${LOJA}', 'Padaria Real'), ('${OUTRA}', 'Outra');
    insert into public.usuario (id, estabelecimento_id, nome, perfil) values
      ('${GESTOR}', '${LOJA}', 'Gestor', 'gestor'), ('${EQUIPE}', '${LOJA}', 'Equipe', 'equipe'),
      ('${GESTOR_OUTRA}', '${OUTRA}', 'Gestor outra', 'gestor');
    insert into public.produto (id, estabelecimento_id, nome, unidade) values ('${FARINHA}', '${LOJA}', 'Farinha', 'kg');
    insert into public.fornecedor (id, estabelecimento_id, nome, whatsapp) values ('${MOINHO}', '${LOJA}', 'Moinho', '11900000001');
    insert into public.produto_fornecedor (estabelecimento_id, produto_id, fornecedor_id) values ('${LOJA}', '${FARINHA}', '${MOINHO}');
  `);
  await como(db, GESTOR, `insert into public.cotacao (id, estabelecimento_id) values ('${COTACAO}', '${LOJA}')`);
  await como(db, GESTOR, `insert into public.cotacao_fornecedor (estabelecimento_id, cotacao_id, fornecedor_id, token_hash)
                          values ('${LOJA}', '${COTACAO}', '${MOINHO}', '${"a".repeat(64)}')`);
  for (const pedido of [PEDIDO, PEDIDO_PENDENTE]) {
    await como(db, GESTOR, `insert into public.pedido (id, estabelecimento_id, cotacao_id, fornecedor_id)
                            values ('${pedido}', '${LOJA}', '${COTACAO}', '${MOINHO}')`);
    await como(db, GESTOR, `insert into public.item_pedido (estabelecimento_id, pedido_id, produto_id, quantidade, preco_unitario)
                            values ('${LOJA}', '${pedido}', '${FARINHA}', 10, 4.10)`);
  }
  await como(db, GESTOR, `insert into public.aprovacao (estabelecimento_id, pedido_id, decisao)
                          values ('${LOJA}', '${PEDIDO}', 'aprovado')`);
});

afterAll(async () => {
  await db.close();
});

describe("envio do pedido ao fornecedor", () => {
  const enviar = (quem: string, pedido: string, canal = "whatsapp") =>
    como(db, quem, `select public.registrar_envio_pedido('${pedido}', '${canal}')`);

  it("pedido ainda não aprovado não é enviado", async () => {
    await expect(enviar(GESTOR, PEDIDO_PENDENTE)).rejects.toThrow(/Só pedidos aprovados/);
  });

  it("equipe e gestor de outro estabelecimento não enviam", async () => {
    await expect(enviar(EQUIPE, PEDIDO)).rejects.toThrow(/Só pedidos aprovados/);
    await expect(enviar(GESTOR_OUTRA, PEDIDO)).rejects.toThrow(/Só pedidos aprovados/);
  });

  it("gestor registra canal, data e autor; a API não grava essas colunas direto", async () => {
    await enviar(GESTOR, PEDIDO, "email");
    const [p] = await sql<{ enviado_fornecedor_canal: string; enviado_fornecedor_por: string; enviado_fornecedor_em: string | null }>(
      `select enviado_fornecedor_canal, enviado_fornecedor_por, enviado_fornecedor_em from public.pedido where id = '${PEDIDO}'`,
    );
    expect(p.enviado_fornecedor_canal).toBe("email");
    expect(p.enviado_fornecedor_por).toBe(GESTOR);
    expect(p.enviado_fornecedor_em).not.toBeNull();
    await expect(
      como(db, GESTOR, `update public.pedido set enviado_fornecedor_canal = 'link' where id = '${PEDIDO}'`),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("quem recebeu o pedido", () => {
  it("receber_pedido grava quem recebeu", async () => {
    await como(db, GESTOR, `select public.receber_pedido('${PEDIDO}')`);
    const [p] = await sql<{ recebido_por: string; recebido_em: string | null }>(
      `select recebido_por, recebido_em from public.pedido where id = '${PEDIDO}'`,
    );
    expect(p.recebido_por).toBe(GESTOR);
    expect(p.recebido_em).not.toBeNull();
  });

  it("a API não troca quem recebeu", async () => {
    await expect(
      como(db, GESTOR, `update public.pedido set recebido_por = '${EQUIPE}' where id = '${PEDIDO}'`),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("canal real da cotação", () => {
  it("gestor registra o canal usado; equipe não altera", async () => {
    await como(db, GESTOR, `update public.cotacao_fornecedor set canal = 'whatsapp' where cotacao_id = '${COTACAO}'`);
    await como(db, EQUIPE, `update public.cotacao_fornecedor set canal = 'email' where cotacao_id = '${COTACAO}'`);
    const [cf] = await sql<{ canal: string }>(`select canal from public.cotacao_fornecedor where cotacao_id = '${COTACAO}'`);
    expect(cf.canal).toBe("whatsapp");
  });
});
