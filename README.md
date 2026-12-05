# EstoqueGestor by KuraMizu

Gestão de estoque e compras para padarias, restaurantes e cafeterias. Roda no navegador e pode ser
instalado na tela inicial (PWA). A equipe lança entradas, saídas e contagens pelo celular; o
gestor recebe os alertas de estoque mínimo, cota com vários fornecedores por link, compara,
aprova e acompanha o gasto.

## Documentação

- [Visão geral do que está pronto](docs/visao-geral.md): telas, requisitos atendidos e próximos passos
- [Escopo, requisitos, roteiro de demonstração e projeção financeira](docs/gestao-estoque-documentacao-projecao.md)
- [Arquitetura e ordem de construção](docs/arquitetura-e-ordem-de-construcao.md)
- [Guia do Supabase e da Vercel](docs/guia-supabase.md)
- [Registros de decisão (ADR)](docs/adr/)
- [Lista de aceite da demonstração](docs/roteiro-demonstracao.md)
- [Sistema visual](DESIGN.md) e [contexto de produto](PRODUCT.md)

## Stack

- Next.js 16 (App Router, Server Actions), React 19, TypeScript, Tailwind CSS 4
- Supabase (PostgreSQL, Auth, RLS); as regras de saldo, aprovação e histórico ficam no banco
- Vercel para publicação (projeto `estoquegestor`): clientes em
  `https://estoquegestor-kuramizu.vercel.app`, testes em `https://estoquegestor-kuramizu-teste.vercel.app`
- E-mail transacional com Resend
- WhatsApp via link wa.me na fase 1; API oficial na fase 2

## Como rodar

Requer Node.js 22 ou mais recente.

```bash
npm install
cp .env.example .env.local   # preencha com os dados do projeto Supabase de desenvolvimento
npm run dev
```

Sem o Supabase configurado, apenas as páginas públicas abrem.

| Comando | O que faz |
|---|---|
| `npm test` | Testes de unidade e de permissões do banco (não precisa de Docker) |
| `npm run lint` | Análise do código |
| `npm run typecheck` | Verificação de tipos |
| `npm run build` | Build de produção |
| `npm run test:e2e` | Testes de tela (antes: `npx playwright install`) |

Para aplicar o banco num projeto Supabase: `npx supabase link` e `npx supabase db push`.

## Status

Fase 1 (MVP). Todas as telas da demonstração estão construídas e ligadas ao banco real; o fluxo
completo (alerta, cotação, comparativo, pedido, aprovação, recebimento) foi testado de ponta a ponta
no projeto de desenvolvimento. Veja o que falta em [docs/visao-geral.md](docs/visao-geral.md).
