# ADR 0003: Saldo mantido por trigger sobre o livro de movimentações

- **Data:** 04/12/2026
- **Status:** aceita

## Decisão

`movimentacao` é o registro oficial, somente de inserção. `produto.estoque_atual` é atualizado por um
trigger na mesma transação, com trava na linha do produto. A API não tem permissão de alterar a coluna.

## Motivo

Leitura rápida de estoque e alertas, sem somar o histórico a cada consulta, e sem risco de o saldo
divergir quando duas pessoas lançam ao mesmo tempo.

## Consequências

Erro de lançamento não se apaga: corrige-se com um ajuste. A restauração da demonstração precisará de
uma exceção controlada (Etapa 7).
