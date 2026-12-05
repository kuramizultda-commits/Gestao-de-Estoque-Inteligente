---
version: 1
slug: "app-app-layout-tsx"
primary_target: "app/(app)/layout.tsx"
related_targets: ["app/(auth)/login/page.tsx","app/cotacao/[token]/page.tsx","app/(suporte)/suporte/page.tsx"]
---

# EstoqueGestor: área logada e páginas públicas (app inteiro, fase 1)

Scope: todas as telas do EstoqueGestor (login, shell, início, estoque, movimentação, cadastros, alertas, solicitações, cotações, pedidos, histórico, financeiro, usuários, demonstração, suporte, página pública do fornecedor). Visitor mode: **Operate**.

Audience and job: Equipe lança e conta estoque no celular, em pé e com pressa; Gestor decide compras no notebook; Fornecedor responde preço pelo celular sem conta.

Constraints: marca pinada (paleta e fontes do kuramizu.com; "EstoqueGestor by KuraMizu"; tom profissional e neutro); toque primeiro (alvos ≥44px); Equipe nunca vê R$; pt-BR; 3s em 4G. Build path: code-led (sem geração de imagem nesta sessão). Concept tournament not run: world pinned by the brand and structure specified by the user; disclosed to the user.

## Direction contract

THESIS: Kura (armazém) + Mizu (água): o estoque é um reservatório, e o nível é a informação. Cada item é lido como um nível com a linha do mínimo marcada; o alerta é o nível cruzando a linha. Recusa o painel SaaS padrão de cartões de KPI em grade e tabelas sem estado.

OWN-WORLD: chão mist #f8f8f5 com segunda camada #f0efeb; chrome e barra lateral em azul-profundo #0a102b/#111a40; azul flow #3784ef só para ação primária, seleção e o "líquido" dos níveis; âmbar #f99c00 para nível abaixo do mínimo, rosa #e30076 só para erro. Sora só em títulos de página e na marca; Figtree em toda a interface, números tabulares. Cantos 2xl/3xl, linhas finas #e2e1da, sombras macias com deslocamento. Ícones lucide em traço único.

STORY: ao abrir, a pessoa vê o que está abaixo do mínimo e a próxima ação (repor, cotar, aprovar); entende que o sistema avisa antes de faltar; age em um toque.

FIRST VIEWPORT: Início do gestor: faixa de resumo em linha (valor em estoque, gasto do mês, itens em alerta) sem cartões-hero; abaixo, a lista de níveis em alerta ocupa a coluna principal com ação "Gerar cotação" no topo da lista; à direita (desktop) aprovações pendentes e solicitações. No celular da equipe: lista de níveis em alerta e o botão central "Movimentar" na barra inferior.

FORM: console operacional de nível (régua de reservatório), posição 1 da lista própria; seed key: none (concept-seed not run; pinned world). Signature interaction: no lançamento, o nível do item se move ao vivo conforme a quantidade, mostrando antes de salvar se vai cruzar o mínimo.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
