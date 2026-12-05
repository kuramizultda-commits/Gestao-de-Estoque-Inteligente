# ADR 0004: Valores financeiros em tabelas só do Gestor

- **Data:** 04/12/2026
- **Status:** aceita

## Contexto

O perfil Equipe consulta produtos, mas não pode ver valores (RF22), e a regra precisa valer no
servidor (RNF05). A RLS filtra linhas, não colunas por perfil.

## Decisão

Custo fica em `produto_custo` e preços em `preco_pago`, pedidos e respostas. Essas tabelas, e a de
fornecedores, só são legíveis pelo Gestor (e pelo suporte em sessão).

## Consequências

Telas do Gestor fazem uma junção a mais. Nenhuma coluna em reais deve ser acrescentada a tabelas
legíveis pela Equipe.
