-- Permissões validadas no banco (RNF05) e isolamento por cliente (RNF06).
-- Duas camadas: GRANT diz quais operações e colunas existem para a API;
-- RLS diz quais linhas cada pessoa alcança.

-- ---------------------------------------------------------------- Ponto de partida: nada

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

revoke all on schema app from public;
grant usage on schema app to authenticated, service_role;
revoke execute on all functions in schema app from public;
grant execute on all functions in schema app to authenticated, service_role;

-- Objetos criados por migrations futuras também nascem sem acesso: conceda explicitamente.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end
$$;

grant execute on function public.registrar_contagem(uuid, numeric, text) to authenticated;
grant execute on function public.iniciar_sessao_suporte(uuid, text) to authenticated;
grant execute on function public.encerrar_sessao_suporte(uuid) to authenticated;
grant execute on function public.criar_estabelecimento(text) to authenticated;

-- ---------------------------------------------------------------- Acesso

grant select, update (nome) on public.estabelecimento to authenticated;
create policy ver on public.estabelecimento for select to authenticated
  using (app.membro_de(id) or app.eh_suporte());
create policy editar on public.estabelecimento for update to authenticated
  using (app.gestor_de(id)) with check (app.gestor_de(id));

grant select, update (nome, perfil, ativo) on public.usuario to authenticated;
create policy ver on public.usuario for select to authenticated
  using (id = auth.uid() or app.gestor_de(estabelecimento_id));
create policy editar on public.usuario for update to authenticated
  using (app.gestor_de(estabelecimento_id)) with check (app.gestor_de(estabelecimento_id));

grant select, insert (estabelecimento_id, email, perfil), update (cancelado_em)
  on public.convite_usuario to authenticated;
create policy ver on public.convite_usuario for select to authenticated
  using (app.gestor_de(estabelecimento_id));
create policy criar on public.convite_usuario for insert to authenticated
  with check (app.gestor_de(estabelecimento_id));
create policy editar on public.convite_usuario for update to authenticated
  using (app.gestor_de(estabelecimento_id)) with check (app.gestor_de(estabelecimento_id));

grant select on public.suporte_plataforma to authenticated;
create policy ver_proprio on public.suporte_plataforma for select to authenticated
  using (usuario_id = auth.uid());

-- O gestor enxerga quando e por que o suporte entrou na conta dele.
grant select on public.sessao_suporte to authenticated;
create policy ver on public.sessao_suporte for select to authenticated
  using (suporte_id = auth.uid() or app.gestor_de(estabelecimento_id));

-- ---------------------------------------------------------------- Estoque (Gestor e Equipe)

grant select, delete, insert (estabelecimento_id, nome), update (nome) on public.categoria to authenticated;
create policy ver on public.categoria for select to authenticated
  using (app.membro_de(estabelecimento_id));
create policy gerir on public.categoria for all to authenticated
  using (app.gestor_de(estabelecimento_id)) with check (app.gestor_de(estabelecimento_id));

-- "estoque_atual" fica de fora: só muda por movimentação.
grant select,
  insert (id, estabelecimento_id, categoria_id, nome, unidade, estoque_minimo, ativo),
  update (categoria_id, nome, unidade, estoque_minimo, ativo)
  on public.produto to authenticated;
create policy ver on public.produto for select to authenticated
  using (app.membro_de(estabelecimento_id));
create policy criar on public.produto for insert to authenticated
  with check (app.gestor_de(estabelecimento_id));
create policy editar on public.produto for update to authenticated
  using (app.gestor_de(estabelecimento_id)) with check (app.gestor_de(estabelecimento_id));

grant select on public.produto_em_alerta to authenticated;

grant select, insert (estabelecimento_id, produto_id, tipo, quantidade, motivo)
  on public.movimentacao to authenticated;
create policy registrar on public.movimentacao for insert to authenticated
  with check (app.membro_de(estabelecimento_id) and responsavel_id = auth.uid());
create policy ver_historico on public.movimentacao for select to authenticated
  using (app.gestor_de(estabelecimento_id));

grant select,
  insert (estabelecimento_id, produto_id, quantidade_sugerida, observacao),
  update (status)
  on public.solicitacao_reposicao to authenticated;
create policy ver on public.solicitacao_reposicao for select to authenticated
  using (app.membro_de(estabelecimento_id));
create policy pedir on public.solicitacao_reposicao for insert to authenticated
  with check (app.membro_de(estabelecimento_id) and solicitado_por = auth.uid());
create policy resolver on public.solicitacao_reposicao for update to authenticated
  using (app.gestor_de(estabelecimento_id)) with check (app.gestor_de(estabelecimento_id));

-- ---------------------------------------------------------------- Somente Gestor

grant select, insert (produto_id, estabelecimento_id, custo_unitario),
  update (custo_unitario, atualizado_em) on public.produto_custo to authenticated;
create policy gerir on public.produto_custo for all to authenticated
  using (app.gestor_de(estabelecimento_id)) with check (app.gestor_de(estabelecimento_id));

grant select,
  insert (id, estabelecimento_id, nome, contato_nome, email, whatsapp, canal_preferido,
          prazo_entrega_dias, pedido_minimo, ativo),
  update (nome, contato_nome, email, whatsapp, canal_preferido, prazo_entrega_dias, pedido_minimo, ativo)
  on public.fornecedor to authenticated;
create policy gerir on public.fornecedor for all to authenticated
  using (app.gestor_de(estabelecimento_id)) with check (app.gestor_de(estabelecimento_id));

grant select, insert, delete on public.produto_fornecedor to authenticated;
create policy gerir on public.produto_fornecedor for all to authenticated
  using (app.gestor_de(estabelecimento_id)) with check (app.gestor_de(estabelecimento_id));

grant select, insert (id, estabelecimento_id), update (status) on public.cotacao to authenticated;
create policy gerir on public.cotacao for all to authenticated
  using (app.gestor_de(estabelecimento_id)) with check (app.gestor_de(estabelecimento_id));

grant select, insert (id, estabelecimento_id, cotacao_id, produto_id, quantidade)
  on public.item_cotacao to authenticated;
create policy gerir on public.item_cotacao for all to authenticated
  using (app.gestor_de(estabelecimento_id)) with check (app.gestor_de(estabelecimento_id));

-- Validade de 7 dias e token não são alteráveis pela API.
grant select, insert (id, estabelecimento_id, cotacao_id, fornecedor_id, token_hash, canal),
  update (enviado_em) on public.cotacao_fornecedor to authenticated;
create policy gerir on public.cotacao_fornecedor for all to authenticated
  using (app.gestor_de(estabelecimento_id)) with check (app.gestor_de(estabelecimento_id));

-- Respostas só são gravadas pelo servidor, após validar o token do fornecedor.
grant select on public.resposta_fornecedor, public.item_resposta to authenticated;
create policy ver on public.resposta_fornecedor for select to authenticated
  using (app.gestor_de(estabelecimento_id));
create policy ver on public.item_resposta for select to authenticated
  using (app.gestor_de(estabelecimento_id));

grant select, insert (id, estabelecimento_id, cotacao_id, fornecedor_id, frete)
  on public.pedido to authenticated;
create policy gerir on public.pedido for all to authenticated
  using (app.gestor_de(estabelecimento_id)) with check (app.gestor_de(estabelecimento_id));

grant select, delete,
  insert (id, estabelecimento_id, pedido_id, produto_id, quantidade, preco_unitario),
  update (quantidade, preco_unitario) on public.item_pedido to authenticated;
create policy gerir on public.item_pedido for all to authenticated
  using (app.gestor_de(estabelecimento_id)) with check (app.gestor_de(estabelecimento_id));

grant select, insert (estabelecimento_id, pedido_id, decisao, observacao)
  on public.aprovacao to authenticated;
create policy ver on public.aprovacao for select to authenticated
  using (app.gestor_de(estabelecimento_id));
create policy decidir on public.aprovacao for insert to authenticated
  with check (
    estabelecimento_id = app.estabelecimento_atual() and app.perfil_atual() = 'gestor'
  );

grant select,
  insert (estabelecimento_id, produto_id, fornecedor_id, quantidade, preco_unitario,
          pedido_id, movimentacao_id, pago_em)
  on public.preco_pago to authenticated;
create policy ver on public.preco_pago for select to authenticated
  using (app.gestor_de(estabelecimento_id));
create policy registrar on public.preco_pago for insert to authenticated
  with check (app.gestor_de(estabelecimento_id));

grant select on public.log_auditoria to authenticated;
create policy ver on public.log_auditoria for select to authenticated
  using (app.gestor_de(estabelecimento_id));
