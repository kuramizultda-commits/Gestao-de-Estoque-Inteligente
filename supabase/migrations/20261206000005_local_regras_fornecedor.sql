-- EstoqueGestor: local do produto, regras do cadastro de fornecedor e trava da unidade.

-- ---------------------------------------------------------------- Local do produto
-- Onde o item fica guardado (ex.: Estoque, Prateleira, Câmara fria). Texto livre, como a categoria.
alter table public.produto
  add column local text check (local is null or length(trim(local)) > 0);

grant insert (local), update (local) on public.produto to authenticated;

-- ---------------------------------------------------------------- Contato do fornecedor
-- Pelo menos um meio de contato, e o canal preferido precisa ter o contato correspondente.
alter table public.fornecedor
  add constraint fornecedor_contato_obrigatorio check (
    nullif(trim(coalesce(email, '')), '') is not null
    or nullif(trim(coalesce(whatsapp, '')), '') is not null
  ),
  add constraint fornecedor_canal_com_contato check (
    (canal_preferido <> 'email' or nullif(trim(coalesce(email, '')), '') is not null)
    and (canal_preferido <> 'whatsapp' or nullif(trim(coalesce(whatsapp, '')), '') is not null)
  );

-- ---------------------------------------------------------------- Fornecedor ativo com produto
-- Verificado no fim da transação: dá para cadastrar o fornecedor e os produtos dele juntos.
create function app.verificar_fornecedor_com_produto()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_nome text;
begin
  if tg_table_name = 'fornecedor' then
    v_id := new.id;
  else
    v_id := old.fornecedor_id;
  end if;

  select f.nome into v_nome
  from public.fornecedor f
  where f.id = v_id
    and f.ativo
    and not exists (select 1 from public.produto_fornecedor pf where pf.fornecedor_id = f.id);

  if v_nome is not null then
    raise exception 'Não é possível deixar o fornecedor "%" ativo sem produtos. Associe pelo menos 1 produto ou desative o fornecedor.', v_nome
      using errcode = 'P0001';
  end if;
  return null;
end;
$$;

create constraint trigger fornecedor_ativo_com_produto
  after insert or update of ativo on public.fornecedor
  deferrable initially deferred
  for each row execute function app.verificar_fornecedor_com_produto();

create constraint trigger produto_fornecedor_mantem_fornecedor
  after delete or update on public.produto_fornecedor
  deferrable initially deferred
  for each row execute function app.verificar_fornecedor_com_produto();

-- Cadastro do fornecedor e dos produtos que ele fornece numa transação só.
-- Roda com as permissões de quem chama: a RLS (somente gestor) continua valendo.
create function public.salvar_fornecedor(
  p_id uuid,
  p_estabelecimento_id uuid,
  p_dados jsonb,
  p_produtos uuid[]
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid := coalesce(p_id, gen_random_uuid());
  v_est uuid := p_estabelecimento_id;
  v_produtos uuid[] := coalesce(p_produtos, '{}');
begin
  if p_id is null then
    insert into public.fornecedor (
      id, estabelecimento_id, nome, contato_nome, email, whatsapp,
      canal_preferido, prazo_entrega_dias, pedido_minimo, ativo
    ) values (
      v_id, v_est, p_dados ->> 'nome', p_dados ->> 'contato_nome', p_dados ->> 'email', p_dados ->> 'whatsapp',
      (p_dados ->> 'canal_preferido')::public.canal_contato,
      (p_dados ->> 'prazo_entrega_dias')::integer,
      (p_dados ->> 'pedido_minimo')::numeric,
      coalesce((p_dados ->> 'ativo')::boolean, true)
    );
  else
    select f.estabelecimento_id into v_est from public.fornecedor f where f.id = p_id;
    if v_est is null then
      raise exception 'Fornecedor não encontrado.' using errcode = 'P0002';
    end if;
    update public.fornecedor set
      nome = p_dados ->> 'nome',
      contato_nome = p_dados ->> 'contato_nome',
      email = p_dados ->> 'email',
      whatsapp = p_dados ->> 'whatsapp',
      canal_preferido = (p_dados ->> 'canal_preferido')::public.canal_contato,
      prazo_entrega_dias = (p_dados ->> 'prazo_entrega_dias')::integer,
      pedido_minimo = (p_dados ->> 'pedido_minimo')::numeric,
      ativo = coalesce((p_dados ->> 'ativo')::boolean, true)
    where id = p_id;
  end if;

  delete from public.produto_fornecedor
  where fornecedor_id = v_id and not (produto_id = any (v_produtos));

  insert into public.produto_fornecedor (estabelecimento_id, produto_id, fornecedor_id)
  select v_est, x.produto_id, v_id
  from unnest(v_produtos) as x(produto_id)
  on conflict do nothing;

  return v_id;
end;
$$;

revoke all on function public.salvar_fornecedor(uuid, uuid, jsonb, uuid[]) from public, anon;
grant execute on function public.salvar_fornecedor(uuid, uuid, jsonb, uuid[]) to authenticated;

-- ---------------------------------------------------------------- Unidade travada
-- Saldo, histórico, cotações e preços pagos ficam na unidade do cadastro. Trocar a unidade
-- depois do primeiro uso mudaria o significado dos números sem converter nada.
create function app.travar_unidade()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.unidade is distinct from old.unidade and (
    exists (select 1 from public.movimentacao m where m.produto_id = old.id)
    or exists (select 1 from public.item_cotacao i where i.produto_id = old.id)
    or exists (select 1 from public.item_pedido i where i.produto_id = old.id)
    or exists (select 1 from public.preco_pago p where p.produto_id = old.id)
  ) then
    raise exception 'A unidade não pode mudar depois que o produto já foi movimentado, cotado ou comprado: o saldo e o histórico estão em "%". Cadastre um produto novo com a outra unidade.', old.unidade
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger produto_trava_unidade
  before update of unidade on public.produto
  for each row execute function app.travar_unidade();
