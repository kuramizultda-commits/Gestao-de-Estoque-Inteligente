-- Funções de autorização, regras de negócio no banco e auditoria.
-- O schema "app" não é exposto pela API do Supabase.

create schema app;

-- ---------------------------------------------------------------- Quem está acessando

-- Estabelecimento do usuário logado. Nulo se o usuário ou o cliente estiver inativo.
create function app.estabelecimento_atual() returns uuid
language sql stable security definer set search_path = ''
as $$
  select u.estabelecimento_id
  from public.usuario u
  join public.estabelecimento e on e.id = u.estabelecimento_id
  where u.id = auth.uid() and u.ativo and e.ativo
$$;

create function app.perfil_atual() returns public.perfil
language sql stable security definer set search_path = ''
as $$
  select u.perfil from public.usuario u
  where u.id = auth.uid() and u.estabelecimento_id = app.estabelecimento_atual()
$$;

-- Suporte exige cadastro ativo E login com segundo fator (aal2).
create function app.eh_suporte() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and exists (
      select 1 from public.suporte_plataforma s
      where s.usuario_id = auth.uid() and s.ativo
    )
$$;

create function app.suporte_em(p_estabelecimento uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select app.eh_suporte()
    and exists (
      select 1 from public.sessao_suporte s
      where s.suporte_id = auth.uid()
        and s.estabelecimento_id = p_estabelecimento
        and s.encerrada_em is null
        and s.expira_em > now()
    )
$$;

create function app.membro_de(p_estabelecimento uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(p_estabelecimento = app.estabelecimento_atual(), false)
    or app.suporte_em(p_estabelecimento)
$$;

create function app.gestor_de(p_estabelecimento uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
      p_estabelecimento = app.estabelecimento_atual() and app.perfil_atual() = 'gestor',
      false
    )
    or app.suporte_em(p_estabelecimento)
$$;

-- ---------------------------------------------------------------- Histórico imutável (RF09)

create function app.bloquear_alteracao() returns trigger
language plpgsql set search_path = ''
as $$
begin
  raise exception 'A tabela % é somente de inserção', tg_table_name
    using errcode = 'restrict_violation';
end
$$;

do $$
declare t text;
begin
  foreach t in array array['movimentacao', 'preco_pago', 'aprovacao', 'log_auditoria'] loop
    execute format(
      'create trigger imutavel before update or delete on public.%I
         for each row execute function app.bloquear_alteracao()', t);
    execute format(
      'create trigger imutavel_truncate before truncate on public.%I
         for each statement execute function app.bloquear_alteracao()', t);
  end loop;
end
$$;

-- ---------------------------------------------------------------- Saldo de estoque

-- Trava o produto, calcula o saldo e grava os dois na mesma transação.
create function app.aplicar_movimentacao() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_saldo numeric(14, 3);
begin
  -- auth.uid() é nulo apenas em cargas feitas com a chave de serviço.
  if auth.uid() is not null and not app.membro_de(new.estabelecimento_id) then
    raise exception 'Sem acesso a este estabelecimento' using errcode = 'insufficient_privilege';
  end if;

  select p.estoque_atual into v_saldo
  from public.produto p
  where p.id = new.produto_id and p.estabelecimento_id = new.estabelecimento_id
  for update;

  if not found then
    raise exception 'Produto não encontrado' using errcode = 'foreign_key_violation';
  end if;

  new.saldo_anterior := v_saldo;
  new.saldo_posterior := v_saldo
    + case when new.tipo = 'saida' then -new.quantidade else new.quantidade end;
  new.via_suporte := app.suporte_em(new.estabelecimento_id);

  if new.saldo_posterior < 0 then
    raise exception 'Estoque insuficiente: saldo atual %', v_saldo using errcode = 'check_violation';
  end if;

  update public.produto set estoque_atual = new.saldo_posterior where id = new.produto_id;
  return new;
end
$$;

create trigger aplicar_saldo before insert on public.movimentacao
  for each row execute function app.aplicar_movimentacao();

-- Contagem pelo celular (RF03): informa o que foi contado e o banco lança o ajuste.
create function public.registrar_contagem(
  p_produto_id uuid,
  p_quantidade_contada numeric,
  p_motivo text default 'Contagem de estoque'
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_produto record;
  v_id uuid;
begin
  if p_quantidade_contada is null or p_quantidade_contada < 0 then
    raise exception 'Quantidade contada inválida' using errcode = 'check_violation';
  end if;

  select p.estabelecimento_id, p.estoque_atual into v_produto
  from public.produto p
  where p.id = p_produto_id and app.membro_de(p.estabelecimento_id)
  for update;

  if not found then
    raise exception 'Produto não encontrado' using errcode = 'insufficient_privilege';
  end if;

  if round(p_quantidade_contada, 3) = v_produto.estoque_atual then
    return null;
  end if;

  insert into public.movimentacao (estabelecimento_id, produto_id, tipo, quantidade, motivo)
  values (
    v_produto.estabelecimento_id, p_produto_id, 'ajuste',
    round(p_quantidade_contada, 3) - v_produto.estoque_atual, p_motivo
  )
  returning id into v_id;

  return v_id;
end
$$;

-- ---------------------------------------------------------------- Aprovação (RF16)

-- Só o Gestor do próprio estabelecimento decide. O suporte não aprova compras.
create function app.aplicar_aprovacao() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not coalesce(
    new.estabelecimento_id = app.estabelecimento_atual() and app.perfil_atual() = 'gestor',
    false
  ) then
    raise exception 'Somente o gestor pode aprovar pedidos' using errcode = 'insufficient_privilege';
  end if;

  new.decidido_por := auth.uid();
  new.decidido_em := now();

  update public.pedido
  set status = new.decisao::text::public.status_pedido
  where id = new.pedido_id
    and estabelecimento_id = new.estabelecimento_id
    and status = 'aguardando_aprovacao'
    and exists (select 1 from public.item_pedido i where i.pedido_id = new.pedido_id);

  if not found then
    raise exception 'Pedido sem itens ou que não está aguardando aprovação'
      using errcode = 'check_violation';
  end if;

  return new;
end
$$;

create trigger aplicar_decisao before insert on public.aprovacao
  for each row execute function app.aplicar_aprovacao();

-- Depois da decisão, os itens do pedido ficam congelados.
create function app.congelar_itens_pedido() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_pedido uuid;
  v_status public.status_pedido;
begin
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

create trigger congelar before insert or update or delete on public.item_pedido
  for each row execute function app.congelar_itens_pedido();

-- ---------------------------------------------------------------- Outras regras

create function app.resolver_solicitacao() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.status <> old.status then
    new.resolvido_por := auth.uid();
    new.resolvido_em := now();
  end if;
  return new;
end
$$;

create trigger resolver before update on public.solicitacao_reposicao
  for each row execute function app.resolver_solicitacao();

-- Ninguém muda o próprio perfil nem desativa a si mesmo.
create function app.proteger_proprio_acesso() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if old.id = auth.uid() and (new.perfil <> old.perfil or new.ativo <> old.ativo) then
    raise exception 'Não é possível alterar o próprio perfil ou desativar a si mesmo'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end
$$;

create trigger proteger_proprio_acesso before update on public.usuario
  for each row execute function app.proteger_proprio_acesso();

-- ---------------------------------------------------------------- Suporte da plataforma

create function public.iniciar_sessao_suporte(p_estabelecimento_id uuid, p_motivo text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not app.eh_suporte() then
    raise exception 'Acesso restrito ao suporte com segundo fator' using errcode = 'insufficient_privilege';
  end if;

  insert into public.sessao_suporte (suporte_id, estabelecimento_id, motivo)
  values (auth.uid(), p_estabelecimento_id, p_motivo)
  returning id into v_id;

  return v_id;
end
$$;

create function public.encerrar_sessao_suporte(p_sessao_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.sessao_suporte set encerrada_em = now()
  where id = p_sessao_id and suporte_id = auth.uid() and encerrada_em is null;
end
$$;

-- Implantação de cliente novo. O primeiro gestor é convidado pelo servidor.
create function public.criar_estabelecimento(p_nome text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not app.eh_suporte() then
    raise exception 'Acesso restrito ao suporte com segundo fator' using errcode = 'insufficient_privilege';
  end if;

  insert into public.estabelecimento (nome) values (p_nome) returning id into v_id;
  return v_id;
end
$$;

-- ---------------------------------------------------------------- Auditoria (RF09)

create function app.auditar() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_antes jsonb;
  v_depois jsonb;
  v_linha jsonb;
begin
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

do $$
declare t text;
begin
  foreach t in array array[
    'estabelecimento', 'usuario', 'convite_usuario', 'sessao_suporte', 'categoria', 'produto',
    'produto_custo', 'fornecedor', 'produto_fornecedor', 'solicitacao_reposicao', 'cotacao',
    'item_cotacao', 'cotacao_fornecedor', 'pedido', 'item_pedido', 'preco_pago'
  ] loop
    execute format(
      'create trigger auditar after insert or update or delete on public.%I
         for each row execute function app.auditar()', t);
  end loop;
end
$$;
