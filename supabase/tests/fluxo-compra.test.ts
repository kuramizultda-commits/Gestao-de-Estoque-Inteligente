import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { como, criarBanco, id } from "./banco";

const LOJA = id(1);
const DEMO = id(2);
const GESTOR = id(11);
const EQUIPE = id(12);
const GESTOR_DEMO = id(21);
const EQUIPE_DEMO = id(22);
const FARINHA = id(101);
const MOINHO = id(301);
const ATACADO = id(302);
const COTACAO = id(401);
const HASH_MOINHO = "a".repeat(64);
const HASH_ATACADO = "b".repeat(64);

let db: PGlite;

const sql = <T = Record<string, unknown>>(texto: string) =>
  db.query<T>(texto).then((r) => r.rows);
const saldo = async (produto: string) =>
  Number((await sql<{ estoque_atual: string }>(
    `select estoque_atual from public.produto where id = '${produto}'`,
  ))[0].estoque_atual);

beforeAll(async () => {
  db = await criarBanco();
  await db.exec(`
    insert into auth.users (id) values ('${GESTOR}'), ('${EQUIPE}'), ('${GESTOR_DEMO}'), ('${EQUIPE_DEMO}');
    insert into public.estabelecimento (id, nome, eh_demo) values
      ('${LOJA}', 'Padaria Real', false), ('${DEMO}', 'Padaria Demonstração', true);
    insert into public.usuario (id, estabelecimento_id, nome, perfil) values
      ('${GESTOR}', '${LOJA}', 'Gestor', 'gestor'), ('${EQUIPE}', '${LOJA}', 'Equipe', 'equipe'),
      ('${GESTOR_DEMO}', '${DEMO}', 'Gestor demo', 'gestor'), ('${EQUIPE_DEMO}', '${DEMO}', 'Equipe demo', 'equipe');
    insert into public.produto (id, estabelecimento_id, nome, unidade, estoque_minimo) values
      ('${FARINHA}', '${LOJA}', 'Farinha', 'kg', 10);
    insert into public.fornecedor (id, estabelecimento_id, nome, whatsapp) values
      ('${MOINHO}', '${LOJA}', 'Moinho', '11900000001'), ('${ATACADO}', '${LOJA}', 'Atacado', '11900000002');
    insert into public.produto_fornecedor (estabelecimento_id, produto_id, fornecedor_id) values
      ('${LOJA}', '${FARINHA}', '${MOINHO}'), ('${LOJA}', '${FARINHA}', '${ATACADO}');
  `);
  await como(db, GESTOR, `insert into public.cotacao (id, estabelecimento_id) values ('${COTACAO}', '${LOJA}')`);
  await como(db, GESTOR, `update public.cotacao set status = 'enviada' where id = '${COTACAO}'`);
  await como(db, GESTOR, `insert into public.item_cotacao (estabelecimento_id, cotacao_id, produto_id, quantidade)
                          values ('${LOJA}', '${COTACAO}', '${FARINHA}', 50)`);
  await como(db, GESTOR, `insert into public.cotacao_fornecedor (estabelecimento_id, cotacao_id, fornecedor_id, token_hash) values
    ('${LOJA}', '${COTACAO}', '${MOINHO}', '${HASH_MOINHO}'),
    ('${LOJA}', '${COTACAO}', '${ATACADO}', '${HASH_ATACADO}')`);
});

afterAll(async () => {
  await db.close();
});

describe("link público do fornecedor (RF14, RNF07)", () => {
  const obter = (hash: string, papel: "anon" | "authenticated" | "service_role" = "service_role") =>
    como<{ r: { situacao: string; itens?: { id: string; produto: string }[] } }>(
      db, papel === "authenticated" ? GESTOR : null,
      `select public.obter_cotacao_publica('${hash}') as r`, { papel },
    ).then((rows) => rows[0].r);

  it("só o servidor (chave secreta) chama as funções do link", async () => {
    await expect(obter(HASH_MOINHO, "anon")).rejects.toThrow(/permission denied/);
    await expect(obter(HASH_MOINHO, "authenticated")).rejects.toThrow(/permission denied/);
  });

  it("token desconhecido é inválido; válido mostra só os itens", async () => {
    expect((await obter("c".repeat(64))).situacao).toBe("invalido");
    const aberto = await obter(HASH_MOINHO);
    expect(aberto.situacao).toBe("aberto");
    expect(aberto.itens?.map((i) => i.produto)).toEqual(["Farinha"]);
  });

  it("fornecedor responde uma vez; a segunda tentativa é recusada", async () => {
    const [item] = (await obter(HASH_MOINHO)).itens!;
    const enviar = (hash: string, preco: number) =>
      como<{ r: string }>(db, null,
        "select public.responder_cotacao_publica($1, $2::jsonb, 15, 2, 300, 'Entrega pela manhã') as r",
        { papel: "service_role", params: [hash, JSON.stringify([{ item_cotacao_id: item.id, preco_unitario: preco }])] },
      ).then((rows) => rows[0].r);

    expect(await enviar(HASH_MOINHO, 4.1)).toBe("ok");
    expect(await enviar(HASH_MOINHO, 1)).toBe("respondido");
    expect(await enviar(HASH_ATACADO, 4.45)).toBe("ok");
    expect((await obter(HASH_MOINHO)).situacao).toBe("respondido");

    const precos = await como<{ preco_unitario: string }>(db, GESTOR,
      "select preco_unitario from public.item_resposta order by preco_unitario");
    expect(precos.map((p) => Number(p.preco_unitario))).toEqual([4.1, 4.45]);
    expect(await como(db, EQUIPE, "select * from public.item_resposta")).toEqual([]);
  });

  it("link vencido não aceita resposta", async () => {
    await db.exec(`update public.cotacao_fornecedor set respondido_em = null, expira_em = now() - interval '1 minute'
                   where token_hash = '${HASH_ATACADO}'`);
    expect((await obter(HASH_ATACADO)).situacao).toBe("expirado");
  });

  it("renovar troca o token e devolve o prazo de 7 dias", async () => {
    const [{ id: cfId }] = await como<{ id: string }>(db, GESTOR,
      `select id from public.cotacao_fornecedor where token_hash = '${HASH_ATACADO}'`);
    await expect(
      como(db, EQUIPE, `select public.renovar_link_cotacao('${cfId}', '${"d".repeat(64)}')`),
    ).rejects.toThrow(/não pode ser renovado/);
    await como(db, GESTOR, `select public.renovar_link_cotacao('${cfId}', '${"d".repeat(64)}')`);
    expect((await obter(HASH_ATACADO)).situacao).toBe("invalido");
    expect((await obter("d".repeat(64))).situacao).toBe("aberto");
  });
});

describe("recebimento da compra (RF10)", () => {
  const PEDIDO = id(501);

  beforeAll(async () => {
    await como(db, GESTOR, `insert into public.pedido (id, estabelecimento_id, cotacao_id, fornecedor_id, frete)
                            values ('${PEDIDO}', '${LOJA}', '${COTACAO}', '${MOINHO}', 15)`);
    await como(db, GESTOR, `insert into public.item_pedido (estabelecimento_id, pedido_id, produto_id, quantidade, preco_unitario)
                            values ('${LOJA}', '${PEDIDO}', '${FARINHA}', 50, 4.10)`);
  });

  it("não recebe pedido sem aprovação", async () => {
    await expect(como(db, GESTOR, `select public.receber_pedido('${PEDIDO}')`)).rejects.toThrow(/aprovados/);
  });

  it("equipe não recebe nem cancela", async () => {
    await como(db, GESTOR, `insert into public.aprovacao (estabelecimento_id, pedido_id, decisao)
                            values ('${LOJA}', '${PEDIDO}', 'aprovado')`);
    await expect(como(db, EQUIPE, `select public.receber_pedido('${PEDIDO}')`)).rejects.toThrow(/não encontrado/);
    await expect(como(db, EQUIPE, `select public.cancelar_pedido('${PEDIDO}')`)).rejects.toThrow(/não pode ser cancelado/);
  });

  it("gestor recebe: estoque, preço pago, custo e status juntos", async () => {
    await como(db, GESTOR, `select public.receber_pedido('${PEDIDO}')`);
    expect(await saldo(FARINHA)).toBe(50);
    const [preco] = await sql<{ preco_unitario: string; fornecedor_id: string }>(
      "select preco_unitario, fornecedor_id from public.preco_pago");
    expect(Number(preco.preco_unitario)).toBe(4.1);
    expect(preco.fornecedor_id).toBe(MOINHO);
    const [custo] = await sql<{ custo_unitario: string }>(
      `select custo_unitario from public.produto_custo where produto_id = '${FARINHA}'`);
    expect(Number(custo.custo_unitario)).toBe(4.1);
    const [pedido] = await sql<{ status: string }>(`select status from public.pedido where id = '${PEDIDO}'`);
    expect(pedido.status).toBe("recebido");
    await expect(como(db, GESTOR, `select public.receber_pedido('${PEDIDO}')`)).rejects.toThrow(/aprovados/);
  });
});

describe("demonstração (RF24, RF25)", () => {
  const contar = async (tabela: string, loja: string) =>
    Number((await sql<{ n: string }>(
      `select count(*) as n from public.${tabela} where estabelecimento_id = '${loja}'`,
    ))[0].n);

  it("só restaura estabelecimento de demonstração, e só o gestor dele", async () => {
    await expect(como(db, GESTOR, `select public.restaurar_demonstracao('${LOJA}')`)).rejects.toThrow(
      /não é de demonstração/,
    );
    await expect(como(db, EQUIPE_DEMO, `select public.restaurar_demonstracao('${DEMO}')`)).rejects.toThrow(
      /Somente o gestor/,
    );
    await expect(como(db, GESTOR, `select public.restaurar_demonstracao('${DEMO}')`)).rejects.toThrow(
      /Somente o gestor/,
    );
  });

  it("carrega a padaria com histórico, alertas e cotação passada", async () => {
    await como(db, GESTOR_DEMO, `select public.restaurar_demonstracao('${DEMO}')`);
    expect(await contar("produto", DEMO)).toBe(13);
    expect(await contar("fornecedor", DEMO)).toBe(3);
    expect(await contar("preco_pago", DEMO)).toBeGreaterThan(30);
    expect(await contar("log_auditoria", DEMO)).toBe(0);

    const alerta = await como<{ nome: string }>(db, EQUIPE_DEMO,
      "select nome from public.produto_em_alerta order by nome");
    expect(alerta.map((a) => a.nome)).toEqual([
      "Chocolate em pó 50%", "Fermento biológico seco", "Manteiga sem sal", "Ovos",
    ]);

    const [farinha] = await sql<{ estoque_atual: string; estoque_minimo: string }>(
      `select estoque_atual, estoque_minimo from public.produto
       where estabelecimento_id = '${DEMO}' and nome = 'Farinha de trigo tipo 1'`);
    expect(Number(farinha.estoque_atual)).toBe(32);
    expect(Number(farinha.estoque_minimo)).toBe(25);

    // Saldo de cada produto bate com o histórico.
    const divergentes = await sql(`
      select p.nome from public.produto p
      where p.estabelecimento_id = '${DEMO}'
        and p.estoque_atual <> (select sum(case m.tipo when 'saida' then -m.quantidade else m.quantidade end)
                                from public.movimentacao m where m.produto_id = p.id)`);
    expect(divergentes).toEqual([]);

    const [cotacao] = await sql<{ respostas: string }>(`
      select count(*) as respostas from public.resposta_fornecedor where estabelecimento_id = '${DEMO}'`);
    expect(Number(cotacao.respostas)).toBe(3);
  });

  it("restaurar volta ao estado inicial depois de uso, sem tocar no cliente real", async () => {
    const [farinha] = await sql<{ id: string }>(
      `select id from public.produto where estabelecimento_id = '${DEMO}' and nome = 'Farinha de trigo tipo 1'`);
    await como(db, EQUIPE_DEMO, `insert into public.movimentacao (estabelecimento_id, produto_id, tipo, quantidade, motivo)
                                 values ('${DEMO}', '${farinha.id}', 'saida', 10, 'Uso na produção')`);
    const antesLoja = await contar("movimentacao", LOJA);

    await como(db, GESTOR_DEMO, `select public.restaurar_demonstracao('${DEMO}')`);

    const [nova] = await sql<{ estoque_atual: string }>(
      `select estoque_atual from public.produto where estabelecimento_id = '${DEMO}' and nome = 'Farinha de trigo tipo 1'`);
    expect(Number(nova.estoque_atual)).toBe(32);
    expect(await contar("produto", DEMO)).toBe(13);
    expect(await contar("movimentacao", LOJA)).toBe(antesLoja);
  });

  it("fora da restauração, o histórico da demonstração continua imutável", async () => {
    await expect(
      db.query(`delete from public.movimentacao where estabelecimento_id = '${DEMO}'`),
    ).rejects.toThrow(/somente de inserção/);
  });
});
