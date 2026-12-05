-- Zaiko System: quem recebeu o pedido, envio do pedido ao fornecedor e canal real da cotação.

-- ---------------------------------------------------------------- Pedido
alter table public.pedido
  add column recebido_por uuid references auth.users (id),
  add column enviado_fornecedor_em timestamptz,
  add column enviado_fornecedor_canal public.canal_contato,
  add column enviado_fornecedor_por uuid references auth.users (id);

-- Quem recebeu: gravado pelo banco no momento em que o pedido vira "recebido".
-- Vale para receber_pedido e para a carga da demonstração.
create function app.registrar_recebedor() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.status = 'recebido' and old.status is distinct from 'recebido' then
    -- Sem usuário logado (carga da demonstração pelo servidor): quem criou o pedido.
    new.recebido_por := coalesce(new.recebido_por, auth.uid(), new.criado_por);
    new.recebido_em := coalesce(new.recebido_em, now());
  end if;
  return new;
end
$$;

create trigger registrar_recebedor before update of status on public.pedido
  for each row execute function app.registrar_recebedor();

-- Pedidos já recebidos: quem recebeu é quem lançou a entrada no estoque.
-- A correção não entra no registro de alterações (não é uma ação de usuário).
select set_config('app.restaurando_demo', 'on', true);
update public.pedido p
set recebido_por = m.responsavel_id
from (
  select distinct on (pedido_id) pedido_id, responsavel_id
  from public.movimentacao
  where pedido_id is not null and tipo = 'entrada'
  order by pedido_id, criado_em
) m
where m.pedido_id = p.id and p.status = 'recebido' and p.recebido_por is null;
select set_config('app.restaurando_demo', 'off', true);

-- Envio do pedido ao fornecedor (WhatsApp, e-mail ou link copiado), depois da aprovação.
create function public.registrar_envio_pedido(p_pedido_id uuid, p_canal public.canal_contato)
returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare
  v_em timestamptz;
begin
  update public.pedido p
  set enviado_fornecedor_em = now(), enviado_fornecedor_canal = p_canal, enviado_fornecedor_por = auth.uid()
  where p.id = p_pedido_id
    and app.gestor_de(p.estabelecimento_id)
    and p.status in ('aprovado', 'recebido')
  returning p.enviado_fornecedor_em into v_em;

  if not found then
    raise exception 'Só pedidos aprovados podem ser enviados ao fornecedor.' using errcode = 'check_violation';
  end if;
  return v_em;
end
$$;

revoke execute on function public.registrar_envio_pedido(uuid, public.canal_contato) from public, anon;
grant execute on function public.registrar_envio_pedido(uuid, public.canal_contato) to authenticated, service_role;

-- ---------------------------------------------------------------- Cotação
-- O canal passa a registrar por onde o link foi enviado de fato (WhatsApp, e-mail ou link),
-- para o pedido voltar ao fornecedor pelo mesmo caminho.
grant update (canal) on public.cotacao_fornecedor to authenticated;
