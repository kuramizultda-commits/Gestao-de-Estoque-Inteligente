# Gestão de Estoque Inteligente

Sistema web (PWA responsivo) de gestão de estoque para padarias, restaurantes e cafeterias, com cotação automática a fornecedores.

## Documentação

- [Escopo, requisitos, roteiro de demonstração e projeção financeira](docs/gestao-estoque-documentacao-projecao.md)
- [Arquitetura e ordem de construção](docs/arquitetura-e-ordem-de-construcao.md)
- [Registros de decisão (ADR)](docs/adr/)
- [Lista de aceite da demonstração](docs/roteiro-demonstracao.md)

## Stack

- Next.js (React) como PWA responsivo, TypeScript, Tailwind CSS e shadcn/ui
- Supabase (PostgreSQL, Auth, RLS)
- Vercel para publicação
- E-mail transacional com Resend
- WhatsApp via link wa.me na fase 1; API oficial na fase 2

## Como rodar

Requer Node.js 22 ou mais recente.

```bash
npm install
cp .env.example .env.local   # preencha com os dados do projeto Supabase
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

Fase 1 (MVP). Estrutura, banco inicial e plano prontos; as telas serão construídas por etapa.
