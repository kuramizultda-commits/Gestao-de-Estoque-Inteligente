# ADR 0005: Resposta do fornecedor por link com token

- **Data:** 04/12/2026
- **Status:** aceita

## Decisão

Cada fornecedor recebe um token aleatório de 32 bytes na URL. O banco guarda apenas o SHA-256.
O link vale **7 dias** e aceita uma resposta. A página consulta o banco somente pelo servidor.

## Motivo

O fornecedor não cria conta (RF14) e nunca enxerga o preço de outro (RNF07). Um vazamento do banco
não revela links utilizáveis.

## Consequências

O link não pode ser recuperado depois de criado: reenviar significa gerar outro. Quem tiver o link
pode responder, então ele só deve ser enviado ao próprio fornecedor.
