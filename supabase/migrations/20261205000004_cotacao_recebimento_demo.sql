-- Etapas 5 e 7: resposta do fornecedor pelo link, recebimento da compra e demonstração.

-- ---------------------------------------------------------------- Exceção controlada da demonstração
-- O histórico é imutável. A única exceção é restaurar um estabelecimento marcado como
-- demonstração, e só dentro da função restaurar_demonstracao (RF25).

create function app.restaurando_demo(p_estabelecimento uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(current_setting('app.restaurando_demo', true), '') = 'on'
    and exists (
      select 1 from public.estabelecimento e where e.id = p_estabelecimento and e.eh_demo
    )
$$;

grant execute on function app.restaurando_demo(uuid) to authenticated, service_role;

create or replace function app.bloquear_alteracao() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if app.restaurando_demo(old.estabelecimento_id) then
      return old;
    end if;
  end if;
  raise exception 'A tabela % é somente de inserção', tg_table_name
    using errcode = 'restrict_violation';
end
$$;

create or replace function app.congelar_itens_pedido() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_pedido uuid;
  v_status public.status_pedido;
begin
  if tg_op = 'DELETE' then
    if app.restaurando_demo(old.estabelecimento_id) then
      return old;
    end if;
  end if;

  foreach v_pedido in array
    case tg_op
      when 'INSERT' then array[new.pedido_id]
      when 'DELETE' then array[old.pedido_id]
      else array[old.pedido_id, new.pedido_id]
    end
  loop
    select p.status into v_status from public.pedido p where p.id = v_pedido for share;
    if v_status is distinct from 'aguardando_aprovacao' then
      raise exception 'Pedido já decidido: itens não podem mudar' using errcode = 'restrict_violation';
    end if;
  end loop;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end
$$;

-- A carga e a limpeza da demonstração não poluem o registro de alterações.
create or replace function app.auditar() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_antes jsonb;
  v_depois jsonb;
  v_linha jsonb;
begin
  if coalesce(current_setting('app.restaurando_demo', true), '') = 'on' then
    return null;
  end if;

  -- O hash do link do fornecedor não vai para o registro.
  if tg_op <> 'INSERT' then v_antes := to_jsonb(old) - 'token_hash'; end if;
  if tg_op <> 'DELETE' then v_depois := to_jsonb(new) - 'token_hash'; end if;

  if tg_op = 'UPDATE' then
    -- Mudança só de saldo já está registrada em "movimentacao".
    if (v_antes - 'estoque_atual') = (v_depois - 'estoque_atual') then
      return null;
    end if;
  end if;

  v_linha := coalesce(v_depois, v_antes);

  insert into public.log_auditoria
    (estabelecimento_id, tabela, registro_id, operacao, antes, depois, autor_id, via_suporte)
  values (
    coalesce(v_linha ->> 'estabelecimento_id', v_linha ->> 'id')::uuid,
    tg_table_name,
    coalesce(v_linha ->> 'id', concat_ws(':', v_linha ->> 'produto_id', v_linha ->> 'fornecedor_id')),
    tg_op,
    v_antes,
    v_depois,
    auth.uid(),
    exists (select 1 from public.suporte_plataforma s where s.usuario_id = auth.uid())
  );
  return null;
end
$$;

-- ---------------------------------------------------------------- Link público do fornecedor (RF14, RNF07)
-- Chamadas somente pelo servidor do sistema (chave secreta), depois de calcular o hash do token.
-- Devolvem apenas os itens daquela cotação; nunca preços de outros fornecedores.

create function public.obter_cotacao_publica(p_token_hash text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v record;
begin
  select cf.expira_em, cf.respondido_em, c.status, c.id as cotacao_id,
         e.nome as estabelecimento, f.nome as fornecedor
    into v
  from public.cotacao_fornecedor cf
  join public.cotacao c on c.id = cf.cotacao_id
  join public.estabelecimento e on e.id = cf.estabelecimento_id
  join public.fornecedor f on f.id = cf.fornecedor_id
  where cf.token_hash = p_token_hash;

  if not found then
    return jsonb_build_object('situacao', 'invalido');
  end if;
  if v.respondido_em is not null then
    return jsonb_build_object('situacao', 'respondido', 'estabelecimento', v.estabelecimento,
                              'respondido_em', v.respondido_em);
  end if;
  if v.status <> 'enviada' then
    return jsonb_build_object('situacao', 'encerrada', 'estabelecimento', v.estabelecimento);
  end if;
  if v.expira_em <= now() then
    return jsonb_build_object('situacao', 'expirado', 'estabelecimento', v.estabelecimento);
  end if;

  return jsonb_build_object(
    'situacao', 'aberto',
    'estabelecimento', v.estabelecimento,
    'fornecedor', v.fornecedor,
    'expira_em', v.expira_em,
    'itens', coalesce((
      select jsonb_agg(
        jsonb_build_object('id', i.id, 'produto', p.nome, 'unidade', p.unidade, 'quantidade', i.quantidade)
        order by p.nome)
      from public.item_cotacao i
      join public.produto p on p.id = i.produto_id
      where i.cotacao_id = v.cotacao_id
    ), '[]'::jsonb)
  );
end
$$;

create function public.responder_cotacao_publica(
  p_token_hash text,
  p_itens jsonb,
  p_frete numeric default 0,
  p_prazo_entrega_dias integer default null,
  p_pedido_minimo numeric default null,
  p_observacao text default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v record;
  v_resposta uuid;
begin
  select cf.id, cf.estabelecimento_id, cf.cotacao_id, cf.expira_em, cf.respondido_em,
         c.status as status_cotacao
    into v
  from public.cotacao_fornecedor cf
  join public.cotacao c on c.id = cf.cotacao_id
  where cf.token_hash = p_token_hash
  for update of cf;

  if not found then return 'invalido'; end if;
  if v.respondido_em is not null then return 'respondido'; end if;
  if v.status_cotacao <> 'enviada' then return 'encerrada'; end if;
  if v.expira_em <= now() then return 'expirado'; end if;

  if p_itens is null or jsonb_typeof(p_itens) <> 'array' then
    raise exception 'Itens inválidos' using errcode = 'check_violation';
  end if;

  insert into public.resposta_fornecedor
    (estabelecimento_id, cotacao_id, cotacao_fornecedor_id, frete, prazo_entrega_dias, pedido_minimo, observacao)
  values (
    v.estabelecimento_id, v.cotacao_id, v.id, coalesce(p_frete, 0), p_prazo_entrega_dias,
    p_pedido_minimo, nullif(trim(coalesce(p_observacao, '')), '')
  )
  returning id into v_resposta;

  insert into public.item_resposta (estabelecimento_id, cotacao_id, resposta_id, item_cotacao_id, preco_unitario)
  select v.estabelecimento_id, v.cotacao_id, v_resposta, i.id, (x ->> 'preco_unitario')::numeric
  from jsonb_array_elements(p_itens) x
  join public.item_cotacao i
    on i.id = (x ->> 'item_cotacao_id')::uuid and i.cotacao_id = v.cotacao_id;

  update public.cotacao_fornecedor set respondido_em = now() where id = v.id;
  return 'ok';
end
$$;

revoke execute on function public.obter_cotacao_publica(text) from public, anon, authenticated;
revoke execute on function public.responder_cotacao_publica(text, jsonb, numeric, integer, numeric, text)
  from public, anon, authenticated;
grant execute on function public.obter_cotacao_publica(text) to service_role;
grant execute on function public.responder_cotacao_publica(text, jsonb, numeric, integer, numeric, text)
  to service_role;

-- Reenviar significa gerar outro link: o anterior deixa de valer e o prazo volta a 7 dias.
create function public.renovar_link_cotacao(p_cotacao_fornecedor_id uuid, p_token_hash text)
returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare
  v_expira timestamptz;
begin
  update public.cotacao_fornecedor cf
  set token_hash = p_token_hash, expira_em = now() + interval '7 days', enviado_em = null
  where cf.id = p_cotacao_fornecedor_id
    and app.gestor_de(cf.estabelecimento_id)
    and cf.respondido_em is null
    and exists (select 1 from public.cotacao c where c.id = cf.cotacao_id and c.status = 'enviada')
  returning cf.expira_em into v_expira;

  if not found then
    raise exception 'Este link não pode ser renovado' using errcode = 'check_violation';
  end if;
  return v_expira;
end
$$;

-- ---------------------------------------------------------------- Recebimento da compra (RF10)
-- Tudo ou nada: entrada no estoque, preço pago, custo do produto e status do pedido.

create function public.receber_pedido(p_pedido_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_pedido record;
  v_item record;
  v_mov uuid;
begin
  select * into v_pedido from public.pedido where id = p_pedido_id for update;

  if not found or not app.gestor_de(v_pedido.estabelecimento_id) then
    raise exception 'Pedido não encontrado' using errcode = 'insufficient_privilege';
  end if;
  if v_pedido.status <> 'aprovado' then
    raise exception 'Somente pedidos aprovados podem ser recebidos' using errcode = 'check_violation';
  end if;

  for v_item in select * from public.item_pedido where pedido_id = p_pedido_id loop
    insert into public.movimentacao (estabelecimento_id, produto_id, tipo, quantidade, motivo, pedido_id)
    values (v_pedido.estabelecimento_id, v_item.produto_id, 'entrada', v_item.quantidade,
            'Recebimento de compra', p_pedido_id)
    returning id into v_mov;

    insert into public.preco_pago
      (estabelecimento_id, produto_id, fornecedor_id, quantidade, preco_unitario, pedido_id, movimentacao_id)
    values (v_pedido.estabelecimento_id, v_item.produto_id, v_pedido.fornecedor_id, v_item.quantidade,
            v_item.preco_unitario, p_pedido_id, v_mov);

    insert into public.produto_custo (produto_id, estabelecimento_id, custo_unitario)
    values (v_item.produto_id, v_pedido.estabelecimento_id, v_item.preco_unitario)
    on conflict (produto_id) do update
      set custo_unitario = excluded.custo_unitario, atualizado_em = now();
  end loop;

  update public.pedido set status = 'recebido', recebido_em = now() where id = p_pedido_id;
end
$$;

create function public.cancelar_pedido(p_pedido_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.pedido p set status = 'cancelado'
  where p.id = p_pedido_id
    and app.gestor_de(p.estabelecimento_id)
    and p.status in ('aguardando_aprovacao', 'aprovado');

  if not found then
    raise exception 'Este pedido não pode ser cancelado' using errcode = 'check_violation';
  end if;
end
$$;

-- ---------------------------------------------------------------- Demonstração (RF24, RF25)

create function app.semear_demonstracao(p_est uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_gestor uuid;
  v_equipe uuid;
  v_hoje timestamptz := date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
  v_cotacao uuid;
  v_ev record;
  v_mov uuid;
  v_linha record;
begin
  select id into v_gestor from public.usuario
  where estabelecimento_id = p_est and perfil = 'gestor' and ativo order by criado_em limit 1;
  select id into v_equipe from public.usuario
  where estabelecimento_id = p_est and perfil = 'equipe' and ativo order by criado_em limit 1;
  v_gestor := coalesce(v_gestor, auth.uid());
  if v_gestor is null then
    raise exception 'A demonstração precisa de um gestor cadastrado';
  end if;
  v_equipe := coalesce(v_equipe, v_gestor);

  -- Categorias e fornecedores fictícios.
  create temp table _cat (chave text primary key, id uuid) on commit drop;
  insert into _cat values
    ('secos', gen_random_uuid()), ('laticinios', gen_random_uuid()),
    ('bebidas', gen_random_uuid()), ('embalagens', gen_random_uuid());
  insert into public.categoria (id, estabelecimento_id, nome)
  select id, p_est, case chave
      when 'secos' then 'Farinhas e secos' when 'laticinios' then 'Laticínios e ovos'
      when 'bebidas' then 'Cafés e bebidas' else 'Embalagens' end
  from _cat;

  create temp table _forn (chave text primary key, id uuid) on commit drop;
  insert into _forn values ('moinho', gen_random_uuid()), ('serra', gen_random_uuid()),
                           ('atacado', gen_random_uuid());
  insert into public.fornecedor
    (id, estabelecimento_id, nome, contato_nome, email, whatsapp, canal_preferido, prazo_entrega_dias, pedido_minimo)
  select f.id, p_est, d.nome, d.contato, d.email, d.whats, d.canal::public.canal_contato, d.prazo, d.minimo
  from _forn f
  join (values
    ('moinho', 'Moinho Bom Grão', 'Carlos Menezes', 'vendas@moinhobomgrao.example.com', '11900000001', 'whatsapp', 2, 300.00),
    ('serra', 'Laticínios Serra Azul', 'Fernanda Lima', 'pedidos@serraazul.example.com', '11900000002', 'email', 1, 200.00),
    ('atacado', 'Atacadista Paulistano', 'Rogério Santos', 'comercial@atacadistapaulistano.example.com', '11900000003', 'link', 3, 500.00)
  ) d(chave, nome, contato, email, whats, canal, prazo, minimo) on d.chave = f.chave;

  -- Produtos: estoque final, consumo a cada 2 dias e preço base.
  -- Compras a cada 15 dias repõem o consumo do período (7,5 x consumo).
  create temp table _prod (
    id uuid primary key, nome text, unidade text, cat text, minimo numeric, final numeric,
    uso numeric, preco numeric, forn text, extras text[], motivo text
  ) on commit drop;
  insert into _prod values
    (gen_random_uuid(), 'Farinha de trigo tipo 1', 'kg', 'secos', 25, 32, 6, 4.20, 'moinho', '{atacado}', 'Uso na produção'),
    (gen_random_uuid(), 'Açúcar refinado', 'kg', 'secos', 10, 14, 1.6, 4.80, 'moinho', '{atacado}', 'Uso na produção'),
    (gen_random_uuid(), 'Fermento biológico seco', 'kg', 'secos', 2, 1.5, 0.2, 38.90, 'moinho', '{}', 'Uso na produção'),
    (gen_random_uuid(), 'Sal refinado', 'kg', 'secos', 3, 6, 0.4, 2.30, 'moinho', '{atacado}', 'Uso na produção'),
    (gen_random_uuid(), 'Manteiga sem sal', 'kg', 'laticinios', 5, 3.5, 0.8, 42.00, 'serra', '{}', 'Uso na produção'),
    (gen_random_uuid(), 'Leite integral', 'L', 'laticinios', 12, 18, 2.4, 5.40, 'serra', '{atacado}', 'Uso na produção'),
    (gen_random_uuid(), 'Ovos', 'dúzia', 'laticinios', 6, 4, 1.2, 11.50, 'serra', '{}', 'Uso na produção'),
    (gen_random_uuid(), 'Queijo muçarela', 'kg', 'laticinios', 4, 7, 0.8, 39.90, 'serra', '{}', 'Uso na produção'),
    (gen_random_uuid(), 'Café em grãos', 'kg', 'bebidas', 3, 5, 0.4, 68.00, 'atacado', '{}', 'Consumo no atendimento'),
    (gen_random_uuid(), 'Chocolate em pó 50%', 'kg', 'secos', 2, 1.8, 0.4, 36.50, 'atacado', '{}', 'Uso na produção'),
    (gen_random_uuid(), 'Óleo de soja', 'L', 'secos', 4, 9, 0.8, 7.90, 'atacado', '{}', 'Uso na produção'),
    (gen_random_uuid(), 'Saco de papel para pão (100 un.)', 'pacote', 'embalagens', 5, 8, 0.8, 18.90, 'atacado', '{}', 'Consumo no atendimento'),
    (gen_random_uuid(), 'Copo descartável 180 ml (100 un.)', 'pacote', 'embalagens', 4, 6, 0.8, 9.80, 'atacado', '{}', 'Consumo no atendimento');

  insert into public.produto (id, estabelecimento_id, categoria_id, nome, unidade, estoque_minimo, criado_em)
  select p.id, p_est, c.id, p.nome, p.unidade, p.minimo, v_hoje - interval '61 days'
  from _prod p join _cat c on c.chave = p.cat;

  insert into public.produto_fornecedor (estabelecimento_id, produto_id, fornecedor_id)
  select p_est, p.id, f.id
  from _prod p join _forn f on f.chave = any (array[p.forn] || p.extras);

  -- Cotação passada (dia -17) que originou as compras de farinha, açúcar e manteiga do dia -15 (RF19).
  v_cotacao := gen_random_uuid();
  insert into public.cotacao (id, estabelecimento_id, status, criado_por, criado_em)
  values (v_cotacao, p_est, 'encerrada', v_gestor, v_hoje - interval '17 days' + interval '10 hours');

  create temp table _cot (produto text, quantidade numeric, moinho numeric, serra numeric, atacado numeric, venc text)
    on commit drop;
  insert into _cot values
    ('Farinha de trigo tipo 1', 45, 4.10, null, 4.45, 'moinho'),
    ('Açúcar refinado', 12, 4.75, null, 4.60, 'atacado'),
    ('Manteiga sem sal', 6, null, 41.00, 44.50, 'serra');

  insert into public.item_cotacao (estabelecimento_id, cotacao_id, produto_id, quantidade)
  select p_est, v_cotacao, p.id, c.quantidade from _cot c join _prod p on p.nome = c.produto;

  insert into public.cotacao_fornecedor
    (estabelecimento_id, cotacao_id, fornecedor_id, token_hash, canal, criado_em, expira_em, enviado_em, respondido_em)
  select p_est, v_cotacao, f.id, encode(sha256(convert_to(gen_random_uuid()::text, 'UTF8')), 'hex'),
         'link', v_hoje - interval '17 days' + interval '10 hours', v_hoje - interval '10 days',
         v_hoje - interval '17 days' + interval '10 hours', v_hoje - interval '16 days' + interval '9 hours'
  from _forn f;

  insert into public.resposta_fornecedor
    (estabelecimento_id, cotacao_id, cotacao_fornecedor_id, frete, prazo_entrega_dias, pedido_minimo, respondido_em)
  select p_est, v_cotacao, cf.id,
         case f.chave when 'atacado' then 0 else 25 end,
         case f.chave when 'moinho' then 2 when 'serra' then 1 else 3 end,
         case f.chave when 'moinho' then 300 when 'serra' then 200 else 500 end,
         v_hoje - interval '16 days' + interval '9 hours'
  from public.cotacao_fornecedor cf join _forn f on f.id = cf.fornecedor_id
  where cf.cotacao_id = v_cotacao;

  insert into public.item_resposta (estabelecimento_id, cotacao_id, resposta_id, item_cotacao_id, preco_unitario)
  select p_est, v_cotacao, r.id, ic.id,
         case f.chave when 'moinho' then c.moinho when 'serra' then c.serra else c.atacado end
  from public.resposta_fornecedor r
  join public.cotacao_fornecedor cf on cf.id = r.cotacao_fornecedor_id
  join _forn f on f.id = cf.fornecedor_id
  join public.item_cotacao ic on ic.cotacao_id = v_cotacao
  join _prod p on p.id = ic.produto_id
  join _cot c on c.produto = p.nome
  where r.cotacao_id = v_cotacao;

  -- Linhas de compra: dias -45, -30 e -15. No dia -15, os três itens cotados seguem a cotação.
  create temp table _compra (
    dia integer, produto uuid, fornecedor uuid, quantidade numeric, preco numeric, cotacao uuid
  ) on commit drop;
  insert into _compra
  select d.dia, p.id,
         coalesce(fv.id, f.id),
         p.uso * 7.5,
         coalesce(case c.venc when 'moinho' then c.moinho when 'serra' then c.serra else c.atacado end,
                  round(p.preco * d.fator, 2)),
         case when c.produto is not null then v_cotacao end
  from _prod p
  join _forn f on f.chave = p.forn
  cross join (values (-45, 1.00), (-30, 1.03), (-15, 0.98)) d(dia, fator)
  left join _cot c on c.produto = p.nome and d.dia = -15
  left join _forn fv on fv.chave = c.venc;

  create temp table _pedido (id uuid, dia integer, fornecedor uuid, cotacao uuid) on commit drop;
  insert into _pedido
  select gen_random_uuid(), dia, fornecedor, cotacao
  from (select distinct dia, fornecedor, cotacao from _compra) x;

  insert into public.pedido (id, estabelecimento_id, cotacao_id, fornecedor_id, status, criado_por, criado_em)
  select id, p_est, cotacao, fornecedor, 'aguardando_aprovacao', v_gestor,
         v_hoje + make_interval(days => dia - 2) + interval '11 hours'
  from _pedido;

  insert into public.item_pedido (estabelecimento_id, pedido_id, produto_id, quantidade, preco_unitario)
  select p_est, pe.id, c.produto, c.quantidade, c.preco
  from _compra c
  join _pedido pe on pe.dia = c.dia and pe.fornecedor = c.fornecedor
                 and pe.cotacao is not distinct from c.cotacao;

  update public.pedido p set status = 'recebido', recebido_em = v_hoje + make_interval(days => pe.dia) + interval '9 hours'
  from _pedido pe where pe.id = p.id;

  -- Linha do tempo em ordem: estoque inicial, consumo a cada 2 dias e recebimentos.
  for v_ev in
    select * from (
      select v_hoje - interval '60 days' + interval '8 hours' as quando, 1 as ordem, 'inicial' as tipo,
             p.id as produto, p.final + p.uso * 7.5 as quantidade, null::uuid as pedido, p.motivo
      from _prod p
      union all
      select v_hoje + make_interval(days => d) + interval '16 hours', 3, 'saida', p.id, p.uso, null, p.motivo
      from _prod p cross join generate_series(-59, -1, 2) d
      union all
      select v_hoje + make_interval(days => pe.dia) + interval '9 hours', 2, 'pedido', null, null, pe.id, null
      from _pedido pe
    ) t
    order by quando, ordem
  loop
    if v_ev.tipo = 'inicial' then
      insert into public.movimentacao
        (estabelecimento_id, produto_id, tipo, quantidade, motivo, responsavel_id, criado_em)
      values (p_est, v_ev.produto, 'entrada', v_ev.quantidade, 'Estoque inicial', v_gestor, v_ev.quando);
    elsif v_ev.tipo = 'saida' then
      insert into public.movimentacao
        (estabelecimento_id, produto_id, tipo, quantidade, motivo, responsavel_id, criado_em)
      values (p_est, v_ev.produto, 'saida', v_ev.quantidade, v_ev.motivo, v_equipe, v_ev.quando);
    else
      for v_linha in
        select i.produto_id, i.quantidade, i.preco_unitario, pe.fornecedor_id
        from public.item_pedido i join public.pedido pe on pe.id = i.pedido_id
        where i.pedido_id = v_ev.pedido
      loop
        insert into public.movimentacao
          (estabelecimento_id, produto_id, tipo, quantidade, motivo, responsavel_id, pedido_id, criado_em)
        values (p_est, v_linha.produto_id, 'entrada', v_linha.quantidade, 'Recebimento de compra',
                v_gestor, v_ev.pedido, v_ev.quando)
        returning id into v_mov;

        insert into public.preco_pago
          (estabelecimento_id, produto_id, fornecedor_id, quantidade, preco_unitario, pedido_id, movimentacao_id, pago_em)
        values (p_est, v_linha.produto_id, v_linha.fornecedor_id, v_linha.quantidade, v_linha.preco_unitario,
                v_ev.pedido, v_mov, v_ev.quando);
      end loop;
    end if;
  end loop;

  -- Custo atual = último preço pago.
  insert into public.produto_custo (produto_id, estabelecimento_id, custo_unitario, atualizado_em)
  select distinct on (pp.produto_id) pp.produto_id, p_est, pp.preco_unitario, pp.pago_em
  from public.preco_pago pp where pp.estabelecimento_id = p_est
  order by pp.produto_id, pp.pago_em desc;

  -- Pedido de reposição aberto pela equipe.
  insert into public.solicitacao_reposicao
    (estabelecimento_id, produto_id, quantidade_sugerida, observacao, solicitado_por, criado_em)
  select p_est, p.id, 12, 'Acabam amanhã cedo.', v_equipe, now() - interval '3 hours'
  from _prod p where p.nome = 'Ovos';
end
$$;

create function public.restaurar_demonstracao(p_estabelecimento_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_demo boolean;
begin
  select eh_demo into v_demo from public.estabelecimento where id = p_estabelecimento_id;
  if not coalesce(v_demo, false) then
    raise exception 'Este estabelecimento não é de demonstração' using errcode = 'insufficient_privilege';
  end if;
  if auth.uid() is not null and not app.gestor_de(p_estabelecimento_id) then
    raise exception 'Somente o gestor da demonstração pode restaurá-la' using errcode = 'insufficient_privilege';
  end if;

  perform set_config('app.restaurando_demo', 'on', true);

  delete from public.preco_pago where estabelecimento_id = p_estabelecimento_id;
  delete from public.movimentacao where estabelecimento_id = p_estabelecimento_id;
  delete from public.aprovacao where estabelecimento_id = p_estabelecimento_id;
  delete from public.item_pedido where estabelecimento_id = p_estabelecimento_id;
  delete from public.pedido where estabelecimento_id = p_estabelecimento_id;
  delete from public.item_resposta where estabelecimento_id = p_estabelecimento_id;
  delete from public.resposta_fornecedor where estabelecimento_id = p_estabelecimento_id;
  delete from public.cotacao_fornecedor where estabelecimento_id = p_estabelecimento_id;
  delete from public.item_cotacao where estabelecimento_id = p_estabelecimento_id;
  delete from public.cotacao where estabelecimento_id = p_estabelecimento_id;
  delete from public.solicitacao_reposicao where estabelecimento_id = p_estabelecimento_id;
  delete from public.produto_fornecedor where estabelecimento_id = p_estabelecimento_id;
  delete from public.produto_custo where estabelecimento_id = p_estabelecimento_id;
  delete from public.produto where estabelecimento_id = p_estabelecimento_id;
  delete from public.fornecedor where estabelecimento_id = p_estabelecimento_id;
  delete from public.categoria where estabelecimento_id = p_estabelecimento_id;

  perform app.semear_demonstracao(p_estabelecimento_id);

  delete from public.log_auditoria where estabelecimento_id = p_estabelecimento_id;
  perform set_config('app.restaurando_demo', 'off', true);
end
$$;

-- ---------------------------------------------------------------- Permissões das novas funções

revoke execute on function app.semear_demonstracao(uuid) from public;

grant execute on function public.renovar_link_cotacao(uuid, text) to authenticated, service_role;
grant execute on function public.receber_pedido(uuid) to authenticated, service_role;
grant execute on function public.cancelar_pedido(uuid) to authenticated, service_role;
grant execute on function public.restaurar_demonstracao(uuid) to authenticated, service_role;
