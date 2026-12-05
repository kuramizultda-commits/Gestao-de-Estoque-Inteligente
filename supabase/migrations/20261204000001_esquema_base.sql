-- Esquema base: tabelas, tipos e integridade entre estabelecimentos.
-- Regra geral: toda tabela de cliente tem estabelecimento_id e as referências entre
-- tabelas usam chave composta (estabelecimento_id, id). Assim o próprio banco impede
-- que um registro de um cliente aponte para um registro de outro (RNF06).

create type public.perfil as enum ('gestor', 'equipe');
create type public.tipo_movimentacao as enum ('entrada', 'saida', 'ajuste');
create type public.canal_contato as enum ('link', 'email', 'whatsapp');
create type public.status_solicitacao as enum ('aberta', 'atendida', 'recusada');
create type public.status_cotacao as enum ('rascunho', 'enviada', 'encerrada', 'cancelada');
create type public.status_pedido as enum ('aguardando_aprovacao', 'aprovado', 'recusado', 'recebido', 'cancelado');
create type public.decisao_aprovacao as enum ('aprovado', 'recusado');

-- ---------------------------------------------------------------- Acesso

create table public.estabelecimento (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) > 0),
  eh_demo boolean not null default false,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- Um usuário pertence a exatamente um estabelecimento (a chave é o id do login).
create table public.usuario (
  id uuid primary key references auth.users (id) on delete restrict,
  estabelecimento_id uuid not null references public.estabelecimento (id),
  nome text not null check (length(trim(nome)) > 0),
  perfil public.perfil not null,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (estabelecimento_id, id)
);

create table public.convite_usuario (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimento (id),
  email text not null check (position('@' in email) > 1),
  perfil public.perfil not null,
  convidado_por uuid not null default auth.uid() references auth.users (id),
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '7 days',
  aceito_em timestamptz,
  cancelado_em timestamptz
);

-- Desenvolvedores da plataforma. Só é preenchida via SQL ou chave de serviço.
create table public.suporte_plataforma (
  usuario_id uuid primary key references auth.users (id) on delete restrict,
  nome text not null,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- Cada acesso do suporte a um cliente: quem, quando, por quê e até quando.
create table public.sessao_suporte (
  id uuid primary key default gen_random_uuid(),
  suporte_id uuid not null references public.suporte_plataforma (usuario_id),
  estabelecimento_id uuid not null references public.estabelecimento (id),
  motivo text not null check (length(trim(motivo)) >= 5),
  iniciada_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '4 hours',
  encerrada_em timestamptz
);

-- ---------------------------------------------------------------- Cadastros

create table public.categoria (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimento (id),
  nome text not null check (length(trim(nome)) > 0),
  unique (estabelecimento_id, nome),
  unique (estabelecimento_id, id)
);

create table public.produto (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimento (id),
  categoria_id uuid,
  nome text not null check (length(trim(nome)) > 0),
  unidade text not null check (length(trim(unidade)) > 0),
  -- Mantido somente pelo trigger de movimentação.
  estoque_atual numeric(14, 3) not null default 0 check (estoque_atual >= 0),
  estoque_minimo numeric(14, 3) not null default 0 check (estoque_minimo >= 0),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (estabelecimento_id, id),
  foreign key (estabelecimento_id, categoria_id) references public.categoria (estabelecimento_id, id)
);

-- Valores em reais ficam fora de "produto" para o perfil Equipe não os receber (RF22).
create table public.produto_custo (
  produto_id uuid primary key,
  estabelecimento_id uuid not null,
  custo_unitario numeric(14, 4) not null check (custo_unitario >= 0),
  atualizado_em timestamptz not null default now(),
  foreign key (estabelecimento_id, produto_id) references public.produto (estabelecimento_id, id)
);

create table public.fornecedor (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimento (id),
  nome text not null check (length(trim(nome)) > 0),
  contato_nome text,
  email text,
  whatsapp text,
  canal_preferido public.canal_contato not null default 'link',
  prazo_entrega_dias integer check (prazo_entrega_dias >= 0),
  pedido_minimo numeric(14, 2) check (pedido_minimo >= 0),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (estabelecimento_id, id)
);

create table public.produto_fornecedor (
  estabelecimento_id uuid not null,
  produto_id uuid not null,
  fornecedor_id uuid not null,
  primary key (produto_id, fornecedor_id),
  foreign key (estabelecimento_id, produto_id) references public.produto (estabelecimento_id, id),
  foreign key (estabelecimento_id, fornecedor_id) references public.fornecedor (estabelecimento_id, id)
);

-- ---------------------------------------------------------------- Reposição e cotação

create table public.solicitacao_reposicao (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimento (id),
  produto_id uuid not null,
  quantidade_sugerida numeric(14, 3) check (quantidade_sugerida > 0),
  observacao text,
  status public.status_solicitacao not null default 'aberta',
  solicitado_por uuid not null default auth.uid() references auth.users (id),
  criado_em timestamptz not null default now(),
  resolvido_por uuid references auth.users (id),
  resolvido_em timestamptz,
  foreign key (estabelecimento_id, produto_id) references public.produto (estabelecimento_id, id)
);

create table public.cotacao (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimento (id),
  status public.status_cotacao not null default 'rascunho',
  criado_por uuid not null default auth.uid() references auth.users (id),
  criado_em timestamptz not null default now(),
  unique (estabelecimento_id, id)
);

create table public.item_cotacao (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null,
  cotacao_id uuid not null,
  produto_id uuid not null,
  quantidade numeric(14, 3) not null check (quantidade > 0),
  unique (cotacao_id, produto_id),
  unique (estabelecimento_id, cotacao_id, id),
  foreign key (estabelecimento_id, cotacao_id) references public.cotacao (estabelecimento_id, id),
  foreign key (estabelecimento_id, produto_id) references public.produto (estabelecimento_id, id)
);

-- Um link por fornecedor. O token nunca é gravado, só o SHA-256 dele.
create table public.cotacao_fornecedor (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null,
  cotacao_id uuid not null,
  fornecedor_id uuid not null,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  canal public.canal_contato not null default 'link',
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '7 days',
  enviado_em timestamptz,
  respondido_em timestamptz,
  unique (cotacao_id, fornecedor_id),
  unique (estabelecimento_id, cotacao_id, id),
  foreign key (estabelecimento_id, cotacao_id) references public.cotacao (estabelecimento_id, id),
  foreign key (estabelecimento_id, fornecedor_id) references public.fornecedor (estabelecimento_id, id)
);

create table public.resposta_fornecedor (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null,
  cotacao_id uuid not null,
  cotacao_fornecedor_id uuid not null unique,
  frete numeric(14, 2) not null default 0 check (frete >= 0),
  prazo_entrega_dias integer check (prazo_entrega_dias >= 0),
  pedido_minimo numeric(14, 2) check (pedido_minimo >= 0),
  observacao text,
  respondido_em timestamptz not null default now(),
  unique (estabelecimento_id, cotacao_id, id),
  foreign key (estabelecimento_id, cotacao_id, cotacao_fornecedor_id)
    references public.cotacao_fornecedor (estabelecimento_id, cotacao_id, id)
);

create table public.item_resposta (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null,
  cotacao_id uuid not null,
  resposta_id uuid not null,
  item_cotacao_id uuid not null,
  -- Nulo quando o fornecedor não oferece o item.
  preco_unitario numeric(14, 4) check (preco_unitario >= 0),
  unique (resposta_id, item_cotacao_id),
  foreign key (estabelecimento_id, cotacao_id, resposta_id)
    references public.resposta_fornecedor (estabelecimento_id, cotacao_id, id),
  foreign key (estabelecimento_id, cotacao_id, item_cotacao_id)
    references public.item_cotacao (estabelecimento_id, cotacao_id, id)
);

-- ---------------------------------------------------------------- Compra

create table public.pedido (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimento (id),
  cotacao_id uuid,
  fornecedor_id uuid not null,
  status public.status_pedido not null default 'aguardando_aprovacao',
  frete numeric(14, 2) not null default 0 check (frete >= 0),
  criado_por uuid not null default auth.uid() references auth.users (id),
  criado_em timestamptz not null default now(),
  recebido_em timestamptz,
  unique (estabelecimento_id, id),
  foreign key (estabelecimento_id, cotacao_id) references public.cotacao (estabelecimento_id, id),
  foreign key (estabelecimento_id, fornecedor_id) references public.fornecedor (estabelecimento_id, id)
);

create table public.item_pedido (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null,
  pedido_id uuid not null,
  produto_id uuid not null,
  quantidade numeric(14, 3) not null check (quantidade > 0),
  preco_unitario numeric(14, 4) not null check (preco_unitario >= 0),
  unique (pedido_id, produto_id),
  foreign key (estabelecimento_id, pedido_id) references public.pedido (estabelecimento_id, id),
  foreign key (estabelecimento_id, produto_id) references public.produto (estabelecimento_id, id)
);

create table public.aprovacao (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null,
  pedido_id uuid not null unique,
  decisao public.decisao_aprovacao not null,
  observacao text,
  decidido_por uuid not null default auth.uid() references auth.users (id),
  decidido_em timestamptz not null default now(),
  foreign key (estabelecimento_id, pedido_id) references public.pedido (estabelecimento_id, id)
);

-- ---------------------------------------------------------------- Histórico (somente inserção)

create table public.movimentacao (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimento (id),
  produto_id uuid not null,
  tipo public.tipo_movimentacao not null,
  -- Positiva em entrada e saída. No ajuste, o sinal indica o sentido.
  quantidade numeric(14, 3) not null,
  saldo_anterior numeric(14, 3) not null,
  saldo_posterior numeric(14, 3) not null,
  motivo text not null check (length(trim(motivo)) > 0),
  responsavel_id uuid not null default auth.uid() references auth.users (id),
  via_suporte boolean not null default false,
  pedido_id uuid,
  criado_em timestamptz not null default now(),
  unique (estabelecimento_id, id),
  check (
    (tipo in ('entrada', 'saida') and quantidade > 0)
    or (tipo = 'ajuste' and quantidade <> 0)
  ),
  foreign key (estabelecimento_id, produto_id) references public.produto (estabelecimento_id, id),
  foreign key (estabelecimento_id, pedido_id) references public.pedido (estabelecimento_id, id)
);

create table public.preco_pago (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimento (id),
  produto_id uuid not null,
  fornecedor_id uuid not null,
  quantidade numeric(14, 3) not null check (quantidade > 0),
  preco_unitario numeric(14, 4) not null check (preco_unitario >= 0),
  pedido_id uuid,
  movimentacao_id uuid,
  pago_em timestamptz not null default now(),
  foreign key (estabelecimento_id, produto_id) references public.produto (estabelecimento_id, id),
  foreign key (estabelecimento_id, fornecedor_id) references public.fornecedor (estabelecimento_id, id),
  foreign key (estabelecimento_id, pedido_id) references public.pedido (estabelecimento_id, id),
  foreign key (estabelecimento_id, movimentacao_id) references public.movimentacao (estabelecimento_id, id)
);

create table public.log_auditoria (
  id bigint generated always as identity primary key,
  estabelecimento_id uuid not null references public.estabelecimento (id),
  tabela text not null,
  registro_id text not null,
  operacao text not null,
  antes jsonb,
  depois jsonb,
  autor_id uuid,
  via_suporte boolean not null default false,
  criado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------- Índices

create index on public.usuario (estabelecimento_id);
create index on public.produto (estabelecimento_id) where ativo;
create index on public.fornecedor (estabelecimento_id);
create index on public.movimentacao (estabelecimento_id, criado_em desc);
create index on public.movimentacao (produto_id, criado_em desc);
create index on public.preco_pago (estabelecimento_id, pago_em desc);
create index on public.preco_pago (produto_id, fornecedor_id, pago_em desc);
create index on public.pedido (estabelecimento_id, status);
create index on public.cotacao (estabelecimento_id, criado_em desc);
create index on public.solicitacao_reposicao (estabelecimento_id, status);
create index on public.log_auditoria (estabelecimento_id, criado_em desc);
create index on public.sessao_suporte (suporte_id, estabelecimento_id, expira_em);

-- ---------------------------------------------------------------- Visões

-- Alerta de estoque mínimo (RF11). security_invoker: vale a RLS de quem consulta.
create view public.produto_em_alerta
with (security_invoker = true) as
select id, estabelecimento_id, categoria_id, nome, unidade, estoque_atual, estoque_minimo
from public.produto
where ativo and estoque_atual <= estoque_minimo;
