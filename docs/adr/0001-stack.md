# ADR 0001: Stack da fase 1

- **Data:** 04/12/2026
- **Status:** aceita

## Decisão

Next.js (App Router) com TypeScript, Tailwind CSS e shadcn/ui; Supabase (PostgreSQL, Auth, RLS);
Vercel; Resend.

## Motivo

Um único código para todos os aparelhos e serviços gerenciados para login, banco, backup e
hospedagem, com custo fixo baixo. Tailwind e shadcn/ui foram confirmados para a interface.

## Consequências

As regras de acesso ficam em SQL (RLS) e precisam de testes próprios. TypeScript fica na linha 5.9
e o ESLint na linha 9 enquanto `eslint-config-next` e seus plugins não suportarem as seguintes.
